'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { freeSlug, saveError } from '@/lib/admin/slugs';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getWebinar } from '@/lib/data/admin';
import { setDraft } from '@/lib/data/drafts';
import { sendMoved, sendReplayReady, sendTicket } from '@/lib/email/workflows';
import { createZoomMeeting, getZoomStartUrl, toZoomDurationMinutes, updateZoomMeeting, zoomMeetingId } from '@/lib/integrations/zoom';
import { createAdminClient } from '@/lib/supabase/admin';
import { ukLocalToIso } from '@/lib/utils/uk-time';
import { formatZodFieldErrors, webinarSchema, type WebinarInput } from '@/lib/validations/admin';
import type { AdminActionResult } from '@/types/actions';

const refresh = (): void => revalidatePath('/', 'layout');

/** The form has no seconds, so a saved time that does must not look like a change. */
const minuteOf = (iso: string): number => Math.floor(new Date(iso).getTime() / 60_000);

function zoomReason(error: unknown): string {
  console.error('[admin] Zoom:', error);
  return error instanceof Error ? error.message.slice(0, 200) : 'Zoom did not answer';
}

/** Creates a webinar as a draft, or updates one. Keeps the Zoom meeting in step. */
export async function saveWebinar(id: string | null, input: WebinarInput, makeZoom: boolean, tellHolders = false): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = webinarSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: 'Some details need fixing.', fieldErrors: formatZodFieldErrors(parsed.error) };
  const values = parsed.data;
  const before = id ? await getWebinar(id) : null;
  if (id && !before) return { success: false, error: 'This webinar has been deleted.' };

  const scheduledAt = values.scheduledAt ? ukLocalToIso(values.scheduledAt) : null;
  const outcomes = values.outcomes.filter(Boolean);
  const meeting = scheduledAt
    ? { topic: values.title, startTime: scheduledAt, durationMinutes: toZoomDurationMinutes(values.duration), agenda: outcomes.join('\n') || undefined }
    : null;

  let notice: string | undefined;
  const zoom: Record<string, string | null> = {};
  let joinUrl = values.joinUrl || null;
  if (meeting && !joinUrl && makeZoom) {
    try {
      const made = await createZoomMeeting(meeting);
      joinUrl = made.joinUrl;
      zoom.zoom_host_id = made.hostId;
      zoom.zoom_start_url = made.startUrl;
    } catch (error) {
      notice = `Saved, but the Zoom meeting was not created: ${zoomReason(error)}. You can paste a joining link instead.`;
    }
  } else if (meeting && before && before.joinUrl === joinUrl && new Date(scheduledAt!) > new Date()) {
    const meetingId = zoomMeetingId(joinUrl);
    const moved = !before.scheduledAt || new Date(before.scheduledAt).getTime() !== new Date(scheduledAt!).getTime();
    if (meetingId && (moved || before.title !== values.title || before.duration !== values.duration)) {
      try {
        await updateZoomMeeting(meetingId, meeting);
      } catch (error) {
        notice = `Saved here, but Zoom still has the old details: ${zoomReason(error)}. Change the meeting in Zoom too.`;
      }
    }
  }

  const row = {
    slug: values.slug || before?.slug || (await freeSlug('webinars', values.title)),
    title: values.title,
    expert: values.expert,
    discipline: values.discipline || null,
    outcomes,
    duration: values.duration,
    price: values.price === null ? 'TBA' : `£${Number.isInteger(values.price) ? values.price : values.price.toFixed(2)}`,
    status: values.status,
    has_replay: Boolean(values.replayUrl),
    scheduled_at: scheduledAt,
    join_url: joinUrl,
    replay_url: values.replayUrl || null,
    ...zoom,
  };

  const db = createAdminClient() as any;
  if (id) {
    const { error } = await db.from('webinars').update(row).eq('id', id);
    if (error) return saveError(error);
    if (tellHolders && before && before.tickets > 0) {
      const people = `${before.tickets} ${before.tickets === 1 ? 'ticket holder' : 'ticket holders'}`;
      const isMoved = scheduledAt && new Date(scheduledAt) > new Date() && (!before.scheduledAt || minuteOf(before.scheduledAt) !== minuteOf(scheduledAt));
      const hasNewReplay = values.replayUrl && !before.replayUrl;
      if (isMoved) after(() => sendMoved(id, before.scheduledAt));
      if (hasNewReplay) after(() => sendReplayReady(id));
      if (isMoved || hasNewReplay) notice = [notice, `Saved. We are emailing ${people}.`].filter(Boolean).join(' ');
    }
    refresh();
    return { success: true, id, notice };
  }
  const newId = randomUUID();
  const hidden = await setDraft([newId], true);
  if (hidden.error) return saveError({ message: hidden.error });
  const { error } = await db.from('webinars').insert({ id: newId, ...row });
  if (error) {
    await setDraft([newId], false);
    return saveError(error);
  }
  refresh();
  return { success: true, id: newId, notice };
}

/** Copies the wording and price. The copy has no date, links or tickets. */
export async function duplicateWebinar(id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const source = await getWebinar(id);
  if (!source) return { success: false, error: 'This webinar has been deleted.' };
  const newId = randomUUID();
  const hidden = await setDraft([newId], true);
  if (hidden.error) return saveError({ message: hidden.error });
  const { error } = await (createAdminClient() as any).from('webinars').insert({
    id: newId,
    slug: await freeSlug('webinars', source.title),
    title: source.title,
    expert: source.expert,
    discipline: source.discipline || null,
    outcomes: source.outcomes,
    duration: source.duration,
    price: source.price,
    status: 'upcoming',
    has_replay: false,
  });
  if (error) return saveError(error);
  refresh();
  return { success: true, id: newId };
}

/** A fresh link that starts the meeting as the host. */
export async function getHostLink(id: string): Promise<{ url: string } | { error: string }> {
  await requireAdmin();
  const webinar = await getWebinar(id);
  const meetingId = zoomMeetingId(webinar?.joinUrl);
  if (!meetingId) return { error: 'This webinar has no Zoom meeting.' };
  try {
    const url = await getZoomStartUrl(meetingId);
    return url ? { url } : { error: 'Zoom did not give a host link. Start the meeting from your Zoom account.' };
  } catch (error) {
    return { error: `Zoom said: ${zoomReason(error)}. Start the meeting from your Zoom account.` };
  }
}

/** Gives someone a ticket without payment. */
export async function giveTicket(webinarId: string, email: string): Promise<AdminActionResult> {
  await requireAdmin();
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { success: false, error: 'Enter a full email address.' };
  const db = createAdminClient() as any;
  const { data } = await db.from('profiles').select('id, email').ilike('email', address.replace(/([\\%_])/g, '\\$1')).limit(1);
  const person = (data as { id: string }[] | null)?.[0];
  if (!person) return { success: false, error: 'Nobody has signed up with that email. Ask them to create an account first.' };
  const { error } = await db.from('webinar_registrations').insert({ user_id: person.id, webinar_id: webinarId });
  if (error?.code === '23505') return { success: false, error: 'They already have a ticket.' };
  if (error) return saveError(error);
  after(() => sendTicket(person.id, webinarId));
  refresh();
  return { success: true };
}

export async function removeTicket(registrationId: string): Promise<AdminActionResult> {
  await requireAdmin();
  const { error } = await (createAdminClient() as any).from('webinar_registrations').delete().eq('id', registrationId);
  if (error) return saveError(error);
  refresh();
  return { success: true };
}
