'use server';

import { revalidatePath } from 'next/cache';
import { blockEmails, unblockEmail } from '@/lib/auth/blocked-emails';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { clearQuizGuard } from '@/lib/data/quiz-guard';
import { nextSpam } from '@/lib/data/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AdminActionResult } from '@/types/actions';

export async function setAdmin(personId: string, makeAdmin: boolean): Promise<AdminActionResult> {
  const me = await requireAdmin();
  if (personId === me.id) return { success: false, error: 'You cannot change your own access. Ask another admin.' };
  const { error } = await (createAdminClient() as any)
    .from('profiles')
    .update({ role: makeAdmin ? 'admin' : 'member' })
    .eq('id', personId);
  if (error) return { success: false, error: 'Their access could not be changed. Try again.' };
  revalidatePath('/admin', 'layout');
  return { success: true };
}

/** Opens a quiz again before its 24 hours are up, and clears the warning. */
export async function unlockQuiz(personId: string, quizId: string): Promise<AdminActionResult> {
  await requireAdmin();
  const { error } = await clearQuizGuard(personId, quizId);
  if (error) return { success: false, error: 'It could not be unlocked. Try again.' };
  revalidatePath('/', 'layout');
  return { success: true };
}

/** Deletes accounts and everything tied to them. Leaves admins alone, and anyone with a ticket unless told otherwise. */
export async function deletePeople(ids: string[], { block, withTickets }: { block: boolean; withTickets: boolean }): Promise<AdminActionResult> {
  const me = await requireAdmin();
  const wanted = [...new Set(ids)].filter((id) => id !== me.id).slice(0, 200);
  if (!wanted.length) return { success: false, error: 'Choose at least one account. You cannot delete your own.' };
  const admin = createAdminClient();
  const db = admin as any;
  const [people, tickets] = await Promise.all([
    db.from('profiles').select('id, email, role').in('id', wanted),
    db.from('webinar_registrations').select('user_id').in('user_id', wanted),
  ]);
  if (people.error || tickets.error) return { success: false, error: 'The accounts could not be read, so nothing was deleted. Try again.' };
  const holders = new Set((tickets.data as { user_id: string }[]).map((row) => row.user_id));
  const targets = (people.data as { id: string; email: string; role: string }[]).filter((person) => person.role !== 'admin' && (withTickets || !holders.has(person.id)));
  const kept = wanted.length - targets.length;

  const deleted: string[] = [];
  let failed = 0;
  for (const person of targets) {
    const { error } = await admin.auth.admin.deleteUser(person.id).catch((reason: Error) => ({ error: reason }));
    if (error) {
      failed += 1;
      console.error('[admin] could not delete an account:', error.message);
    } else deleted.push(person.email);
  }
  const blocked = block && deleted.length > 0 ? await blockEmails(deleted) : false;
  revalidatePath('/admin', 'layout');

  if (!deleted.length) return { success: false, error: failed ? 'Supabase refused, so nothing was deleted. Check your service role key.' : 'Nothing was deleted. Those accounts are admins, hold a ticket, or are already gone.' };
  const notes = [`${deleted.length} ${deleted.length === 1 ? 'account' : 'accounts'} deleted${blocked ? ' and blocked' : ''}.`];
  if (block && !blocked) notes.push('Their emails could not be blocked.');
  if (kept) notes.push(`${kept} kept, because they are admins, hold a ticket, or are already gone.`);
  if (failed) notes.push(`${failed} could not be deleted.`);
  return { success: true, notice: notes.join(' ') };
}

const BATCH = 40;

export type ClearSpamResult = { error: string } | { deleted: number; kept: number; failed: number; after: string; isDone: boolean };

/**
 * Deletes the next batch of accounts that look like spam. The page calls it again until
 * it is done, so one request never runs for long. Anyone with a ticket or a finished lesson is kept.
 * Emails are not blocked here: adverts are refused at sign-up by their name, and the addresses are often stolen.
 */
export async function clearSpam(after: string): Promise<ClearSpamResult> {
  const me = await requireAdmin();
  try {
    const ids = (await nextSpam(after, BATCH)).map((person) => person.id);
    if (!ids.length) {
      revalidatePath('/admin', 'layout');
      return { deleted: 0, kept: 0, failed: 0, after, isDone: true };
    }
    const admin = createAdminClient();
    const db = admin as any;
    const [tickets, lessons] = await Promise.all([
      db.from('webinar_registrations').select('user_id').in('user_id', ids),
      db.from('user_lesson_completions').select('user_id').in('user_id', ids),
    ]);
    if (tickets.error || lessons.error) return { error: 'The accounts could not be checked, so it stopped. Try again.' };
    const real = new Set([me.id, ...[...tickets.data, ...lessons.data].map((row: { user_id: string }) => row.user_id)]);
    const targets = ids.filter((id) => !real.has(id));
    let failed = 0;
    for (let at = 0; at < targets.length; at += 8) {
      const results = await Promise.all(targets.slice(at, at + 8).map((id) => admin.auth.admin.deleteUser(id).catch((reason: Error) => ({ error: reason }))));
      failed += results.filter((result) => result.error).length;
    }
    if (targets.length && failed === targets.length) return { error: 'Supabase refused to delete them. Wait a minute, then carry on.' };
    return { deleted: targets.length - failed, kept: ids.length - targets.length, failed, after: ids[ids.length - 1], isDone: false };
  } catch (reason) {
    console.error('[admin] could not clear spam:', reason);
    return { error: 'It stopped because Supabase did not answer. Try again to carry on.' };
  }
}

export async function allowEmail(email: string): Promise<AdminActionResult> {
  await requireAdmin();
  if (!(await unblockEmail(email))) return { success: false, error: 'That email is not blocked.' };
  revalidatePath('/admin/settings');
  return { success: true };
}
