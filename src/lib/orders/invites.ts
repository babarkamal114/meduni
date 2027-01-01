import { isEmailBlocked } from '@/lib/auth/blocked-emails';
import { getDraftIds } from '@/lib/data/drafts';
import { enrol } from '@/lib/data/enrolments';
import { profileByEmail } from '@/lib/data/profiles';
import { sendCourse, sendTicket } from '@/lib/email/workflows';
import { createAdminClient } from '@/lib/supabase/admin';
import { makeAccount } from './buyer';
import type { ProductKind } from './paths';

/** How many people can be invited in one go, so that the emails are all sent before the page gives up waiting. */
export const MOST_INVITES = 30;

export type Invited = { email: string; outcome: 'invited' | 'unsent' | 'already' | 'blocked' | 'failed' };

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/** Splits what was typed or pasted into addresses. Also takes "Sara Malik <sara@example.ac.uk>". */
export function readEmails(typed: string): { emails: string[]; wrong: string[] } {
  const parts = typed
    .replace(/[^<>,;\n]*<([^<>]*)>/g, ' $1 ')
    .split(/[\s,;]+/)
    .filter(Boolean);
  const unique = [...new Set(parts.map((part) => part.toLowerCase()))];
  return { emails: unique.filter((part) => EMAIL.test(part)), wrong: unique.filter((part) => !EMAIL.test(part)) };
}

async function place(kind: ProductKind, productId: string, userId: string): Promise<'new' | 'had'> {
  if (kind === 'course') {
    const { error, isNew } = await enrol(userId, productId);
    if (error) throw new Error(error);
    return isNew ? 'new' : 'had';
  }
  const { error } = await (createAdminClient() as any).from('webinar_registrations').insert({ user_id: userId, webinar_id: productId });
  if (error && error.code !== '23505') throw new Error(error.message);
  return error ? 'had' : 'new';
}

async function inviteOne(kind: ProductKind, productId: string, email: string): Promise<Invited> {
  try {
    if (await isEmailBlocked(email)) return { email, outcome: 'blocked' };
    // Their name is asked for when they choose a password.
    const userId = (await profileByEmail(email))?.id ?? (await makeAccount(email, '', false));
    if ((await place(kind, productId, userId)) === 'had') return { email, outcome: 'already' };
    const sent = await (kind === 'course' ? sendCourse : sendTicket)(userId, productId);
    return { email, outcome: sent.ok ? 'invited' : 'unsent' };
  } catch (error) {
    console.error('[invites] Someone was not invited:', error);
    return { email, outcome: 'failed' };
  }
}

/** Gives each person a place without payment, makes an account for anyone new, and emails them. */
export async function invite(kind: ProductKind, productId: string, emails: string[]): Promise<Invited[]> {
  const done: Invited[] = [];
  for (let at = 0; at < emails.length; at += 4) done.push(...(await Promise.all(emails.slice(at, at + 4).map((email) => inviteOne(kind, productId, email)))));
  return done;
}

/** Why nobody can be invited to this yet, or null when they can. */
export async function notReady(kind: ProductKind, productId: string): Promise<string | null> {
  const { data } = await (createAdminClient() as any).from(kind === 'course' ? 'learning_courses' : 'webinars').select('id').eq('id', productId).maybeSingle();
  if (!data) return `This ${kind} has been deleted.`;
  return (await getDraftIds()).has(productId) ? `Publish this ${kind} first. The email takes people straight to it.` : null;
}
