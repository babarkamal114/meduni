'use server';

import { tooMany } from '@/lib/security/rate-limit';
import { getUser } from '@/lib/auth/getUser';
import {
  getWebinarBySlug,
  getWebinarRegistration,
  getPurchasedWebinarSlugsForUser,
  registerUserForWebinar,
  setWebinarRegistrationZoomDetails,
} from '@/lib/data/webinars';
import {
  createMemberPayment,
  grantAccessAfterPaymentFromIntent,
} from '@/lib/stripe/server';
import { openFiles } from '@/lib/storage/files';
import type { ProductKind } from '@/lib/orders/paths';
import { ZoomApiError, createZoomRegistrant, toZoomDurationMinutes } from '@/lib/integrations/zoom';

export type JoinWebinarResult = { url: string } | { error: string };
export type ReplayUrlResult = { url: string } | { error: string };
export type PurchaseTicketResult = { success: true; slug: string } | { success: false; error: string };

/** Only a registration saved against the account counts. Nothing the browser sends can grant access. */
async function hasAccessToSlug(webinarSlug: string): Promise<boolean> {
  return (await getPurchasedWebinarSlugs()).includes(webinarSlug);
}

const JOIN_WINDOW_MINUTES_BEFORE = 15;

function isWithinJoinWindow(scheduledAt: string | null, duration: string): boolean {
  if (!scheduledAt) return true;
  const start = new Date(scheduledAt).getTime();
  const now = Date.now();
  const windowStart = start - JOIN_WINDOW_MINUTES_BEFORE * 60 * 1000;
  // Stay open for the whole session, plus half an hour for questions that run over.
  const end = start + (toZoomDurationMinutes(duration) + 30) * 60 * 1000;
  return now >= windowStart && now <= end;
}

const CONFIRM_FIRST = 'Confirm your email first. Open your dashboard and we will show you how.';

export async function getPurchasedWebinarSlugs(): Promise<string[]> {
  const user = await getUser();
  return user ? getPurchasedWebinarSlugsForUser(user.id) : [];
}

export async function purchaseWebinarTicket(webinarSlug: string): Promise<PurchaseTicketResult> {
  const { isStripeConfigured } = await import('@/lib/stripe/server');
  if (isStripeConfigured()) {
    return { success: false, error: 'Please complete payment through the checkout form.' };
  }

  // Without Stripe, tickets are free. That is only for local development.
  if (process.env.NODE_ENV === 'production') {
    return { success: false, error: 'Card payments are not available right now. Please try again later.' };
  }

  const webinar = await getWebinarBySlug(webinarSlug);
  if (!webinar) return { success: false, error: 'Webinar not found' };

  const user = await getUser();
  if (!user) return { success: false, error: 'Sign in to get a ticket.' };

  const { error } = await registerUserForWebinar(user.id, webinar.id);
  if (error) return { success: false, error };
  return { success: true, slug: webinarSlug };
}

export async function getJoinWebinarUrl(webinarSlug: string): Promise<JoinWebinarResult> {
  const webinar = await getWebinarBySlug(webinarSlug);
  if (!webinar) return { error: 'Webinar not found' };
  if (webinar.status === 'recorded') return { error: 'Webinar has ended. Watch the replay.' };
  const hasAccess = await hasAccessToSlug(webinarSlug);
  if (!hasAccess) return { error: 'You need a ticket to join this webinar.' };
  if (!(await getUser())?.email_verified_at) return { error: CONFIRM_FIRST };
  if (!isWithinJoinWindow(webinar.scheduledAt, webinar.duration))
    return { error: 'Join link is available 15 minutes before start time.' };

  const user = await getUser();
  if (!user) {
    const fallbackUrl = webinar.joinUrl?.trim();
    if (!fallbackUrl) return { error: 'Please sign in to generate your webinar link.' };
    return { url: fallbackUrl };
  }

  if (!webinar.zoomWebinarId) {
    const fallbackUrl = webinar.joinUrl?.trim();
    if (!fallbackUrl) return { error: 'Join link is not available yet.' };
    return { url: fallbackUrl };
  }

  const registration = await getWebinarRegistration(user.id, webinar.id);
  const cachedJoinUrl = registration?.zoomJoinUrl?.trim();
  if (cachedJoinUrl) return { url: cachedJoinUrl };
  if (!registration) {
    const ensured = await registerUserForWebinar(user.id, webinar.id);
    if (ensured.error) return { error: ensured.error };
  }

  const fullName = user.full_name?.trim() || 'MedUni User';
  const [firstName, ...remainingName] = fullName.split(/\s+/);
  const lastName = remainingName.join(' ').trim() || 'User';

  try {
    const registrant = await createZoomRegistrant({
      webinarId: webinar.zoomWebinarId,
      email: user.email,
      firstName: firstName || 'MedUni',
      lastName,
    });

    const { error } = await setWebinarRegistrationZoomDetails(user.id, webinar.id, {
      zoom_registrant_id: registrant.registrantId,
      zoom_join_url: registrant.joinUrl,
    });
    if (error) return { error: 'Failed to save webinar join link. Please try again.' };

    return { url: registrant.joinUrl };
  } catch (error) {
    if (error instanceof ZoomApiError) {
      return { error: `Zoom error: ${error.message}` };
    }
    return { error: 'Failed to generate webinar join link. Please try again.' };
  }
}

export async function getReplayUrl(webinarSlug: string): Promise<ReplayUrlResult> {
  const webinar = await getWebinarBySlug(webinarSlug);
  if (!webinar) return { error: 'Webinar not found' };
  const hasAccess = await hasAccessToSlug(webinarSlug);
  if (!hasAccess) return { error: 'You need a ticket to watch this replay.' };
  if (!(await getUser())?.email_verified_at) return { error: CONFIRM_FIRST };
  if (!webinar.hasReplay) return { error: 'Replay is not available yet.' };
  const url = webinar.replayUrl?.trim();
  if (!url) return { error: 'Replay is not available yet.' };
  return { url: openFiles(url) };
}

export type CreatePaymentIntentActionResult =
  | { clientSecret: string }
  | { error: string };

export async function startMemberPayment(kind: ProductKind, slug: string): Promise<CreatePaymentIntentActionResult> {
  const user = await getUser();
  const wait = user && (await tooMany([['payment', user.id]]));
  if (wait) return { error: `${wait} You have not been charged.` };
  return createMemberPayment(kind === 'course' ? 'course' : 'webinar', slug);
}

export type GrantAccessResult =
  | { success: true; slug: string }
  | { success: false; error: string };

export async function grantAccessAfterPayment(
  paymentIntentId: string
): Promise<GrantAccessResult> {
  return grantAccessAfterPaymentFromIntent(paymentIntentId);
}
