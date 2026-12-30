'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { approveSession } from '@/lib/auth/approved-session';
import { cancelCodes, checkCode, issueCode } from '@/lib/auth/email-code';
import { getPendingEmail, setPendingEmail } from '@/lib/auth/pending-email';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { sendCode, sendWelcome } from '@/lib/email/workflows';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerClient } from '@/lib/supabase/server';

interface Waiting {
  id: string;
  email: string;
  name: string | null;
  isVerified: boolean;
  /** Signed in as this person, so they can go straight in afterwards. */
  isSignedIn: boolean;
}

/** Who is waiting: the signed-in person, or else the address typed here or remembered from sign-up. */
async function findWaiting(typed?: string): Promise<{ email: string | null; person: Waiting | null }> {
  const { data } = await (await createServerClient()).auth.getUser();
  const email = data.user?.email ?? (typed?.trim().toLowerCase() || (await getPendingEmail()));
  if (!email) return { email: null, person: null };
  const query = (createAdminClient() as any).from('profiles').select('id, email, full_name, email_verified_at');
  const { data: row } = await (data.user ? query.eq('id', data.user.id) : query.ilike('email', email.replace(/([\\%_])/g, '\\$1'))).limit(1).maybeSingle();
  return { email, person: row && { id: row.id, email: row.email, name: row.full_name, isVerified: Boolean(row.email_verified_at), isSignedIn: Boolean(data.user) } };
}

const NO_MATCH = 'That code is not right. Check the newest email from us, and type all six numbers.';
const EXPIRED = 'That code has expired or been tried too many times. Ask for a new one below.';

export async function verifyCode(input: { code: string; email?: string; redirect?: string }): Promise<{ error: string }> {
  const code = input.code.replace(/\D/g, '');
  if (code.length !== 6) return { error: 'Type all six numbers from the email.' };
  const { email, person } = await findWaiting(input.email);
  if (!email) return { error: 'Type the email you signed up with.' };
  // The same words whether or not there is an account, so this cannot be used to look people up.
  if (!person) return { error: NO_MATCH };

  const wait = await tooMany([
    ['codePerPerson', person.id],
    ['codePerAddress', await visitorAddress()],
  ]);
  if (wait) return { error: wait };

  if (!person.isVerified) {
    const result = await checkCode(person.id, code);
    if (result !== 'right') return { error: result === 'wrong' ? NO_MATCH : EXPIRED };
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.updateUserById(person.id, { email_confirm: true }).catch((reason: Error) => ({ error: reason }));
    const { error: unsaved } = await (admin as any).from('profiles').update({ email_verified_at: new Date().toISOString() }).eq('id', person.id);
    if (error || unsaved) {
      console.error('[verify] The code was right but could not be saved:', error?.message ?? unsaved?.message);
      return { error: 'The code was right, but we could not save it. Ask for a new code and try again.' };
    }
    if (person.isSignedIn) {
      const { data } = await (await createServerClient()).auth.getSession();
      const { error: notApproved } = await approveSession(data.session);
      if (notApproved) console.error('[verify] The session was not approved:', notApproved);
    }
    after(() => sendWelcome(person.id));
  } else if (!person.isSignedIn) return { error: NO_MATCH };

  const to = safeRedirectPath(input.redirect) ?? '/dashboard';
  redirect(person.isSignedIn ? to : `/sign-in?verified=1&redirect=${encodeURIComponent(to)}`);
}

export async function sendNewCode(typed?: string): Promise<{ success: true } | { success: false; error: string; isRecent?: boolean }> {
  try {
    const wait = await tooMany([['codeEmails', await visitorAddress()]]);
    if (wait) return { success: false, error: wait };
    const { email, person } = await findWaiting(typed);
    if (!email) return { success: false, error: 'Type the email you signed up with first.' };
    if (typed) await setPendingEmail(email);
    if (!person || (person.isVerified && !person.isSignedIn)) return { success: true };
    if (person.isVerified) return { success: false, error: 'Your email is already confirmed. You can open your dashboard.' };
    const issued = await issueCode(person.id);
    if ('error' in issued) return { success: false, ...issued };
    const { ok } = await sendCode(person, issued.code);
    if (!ok) await cancelCodes(person.id);
    return ok ? { success: true } : { success: false, error: 'The email could not be sent. Please try again in a minute, or email us for help.' };
  } catch (error) {
    console.error('[verify] A new code was not sent:', error);
    return { success: false, error: 'Something went wrong. Please try again.' };
  }
}
