'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { profileById } from '@/lib/data/profiles';
import { sentRecently } from '@/lib/email/send';
import { sendCourse, sendTicket } from '@/lib/email/workflows';
import { invite, MOST_INVITES, notReady, readEmails, type Invited } from '@/lib/orders/invites';
import type { ProductKind } from '@/lib/orders/paths';
import { createAdminClient } from '@/lib/supabase/admin';

const list = (items: string[]): string => items.slice(0, 5).join(', ') + (items.length > 5 ? ` and ${items.length - 5} more` : '');

/** Invites people to a webinar or course with nothing to pay. */
export async function invitePeople(kind: ProductKind, productId: string, typed: string): Promise<{ error: string } | { results: Invited[] }> {
  await requireAdmin();
  const { emails, wrong } = readEmails(typed);
  if (wrong.length) return { error: `Check ${wrong.length === 1 ? 'this address' : 'these addresses'}: ${list(wrong)}` };
  if (!emails.length) return { error: 'Enter at least one email address.' };
  if (emails.length > MOST_INVITES) return { error: `You have entered ${emails.length} addresses. Invite up to ${MOST_INVITES} at a time.` };
  const reason = await notReady(kind, productId);
  if (reason) return { error: reason };
  const results = await invite(kind, productId, emails);
  revalidatePath('/', 'layout');
  return { results };
}

/** Sends the invite email again, to someone who has a place without paying. */
export async function resendInvite(kind: ProductKind, placeId: string): Promise<{ error: string | null }> {
  await requireAdmin();
  const [table, column] = kind === 'course' ? ['course_enrolments', 'course_id'] : ['webinar_registrations', 'webinar_id'];
  const { data } = await (createAdminClient() as any).from(table).select(`user_id, ${column}, stripe_payment_intent_id`).eq('id', placeId).maybeSingle();
  const person = data && (await profileById(data.user_id));
  if (!person || data.stripe_payment_intent_id) return { error: 'This invite is no longer there. Refresh the page.' };
  const reason = await notReady(kind, data[column]);
  if (reason) return { error: reason };
  if (await sentRecently(kind === 'course' ? 'course-given' : 'free-ticket', person.email, 60)) return { error: 'We emailed them less than a minute ago. Give it a moment to arrive.' };
  const sent = await (kind === 'course' ? sendCourse : sendTicket)(person.id, data[column], undefined, String(Date.now()));
  return { error: sent.ok ? null : 'The email could not be sent. Check Emails in the menu, then try again.' };
}
