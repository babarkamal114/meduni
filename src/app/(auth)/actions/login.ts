'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { approveSession } from '@/lib/auth/approved-session';
import { cancelCodes, checkCode, issueCode } from '@/lib/auth/email-code';
import { checkPassword, CODE_MINUTES, forgetPassword, rememberPassword, whoGavePassword } from '@/lib/auth/password-step';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { markVerified, profileByEmail, profileById } from '@/lib/data/profiles';
import { sendSignInCode, sendWelcome } from '@/lib/email/workflows';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerClient } from '@/lib/supabase/server';
import { signInSchema, formatZodFieldErrors } from '@/lib/validations/auth';
import type { AuthActionResult } from '@/types/actions';

const NOT_SENT = 'Your password is right, but the email with your code could not be sent. Try again in a minute, or contact us for help.';
const WRONG = 'That email and password do not match. Check both, or reset your password.';

/** Emails a code to someone whose password was right. */
async function emailCode(id: string): Promise<{ error: string | null }> {
  const person = await profileById(id);
  if (!person) return { error: 'We could not find your account. Contact us for help.' };
  const issued = await issueCode(id, CODE_MINUTES);
  if ('error' in issued) return { error: issued.isRecent ? null : issued.error };
  const { ok } = await sendSignInCode(person, issued.code);
  if (ok) return { error: null };
  // Without this, trying again would be told that a code is already on its way.
  await cancelCodes(id);
  return { error: NOT_SENT };
}

/** The first step. The password is checked, but nobody is signed in until they give the code. */
export async function loginAction(formData: FormData): Promise<AuthActionResult> {
  const validation = signInSchema.safeParse({ email: formData.get('email'), password: formData.get('password') });
  if (!validation.success) return { success: false, error: '', fieldErrors: formatZodFieldErrors(validation.error) };
  const { email, password } = validation.data;
  const redirectTo = safeRedirectPath(formData.get('redirect')) ?? '/dashboard';

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return { success: false, error: 'Sign-in is not configured.' };

  const from = await visitorAddress();
  const wait = await tooMany([
    ['signInPerPerson', `${email.toLowerCase()} ${from}`],
    ['signInPerAddress', from],
  ]);
  if (wait) return { success: false, error: wait };

  try {
    const { userId, error } = await checkPassword(email, password);
    // Supabase only says this once the password is right. The code confirms the address as well.
    const isUnconfirmed = error?.code === 'email_not_confirmed' || /not confirmed/i.test(error?.message ?? '');
    if (error && !isUnconfirmed) return { success: false, error: /invalid login/i.test(error.message) ? WRONG : error.message || 'We could not sign you in. Please try again.' };
    const id = userId ?? (await profileByEmail(email))?.id;
    if (!id) return { success: false, error: WRONG };

    const { error: notSent } = await emailCode(id);
    if (notSent) return { success: false, error: notSent };
    await rememberPassword({ id, email });
  } catch (error) {
    console.error('[sign-in] The first step failed:', error);
    return { success: false, error: 'Something went wrong on our side. Please try again.' };
  }
  redirect(`/sign-in/code?redirect=${encodeURIComponent(redirectTo)}`);
}

const START_AGAIN = 'You have been on this page for a while. Go back and sign in again.';

/** The second step. The right code opens the session. */
export async function checkSignInCode(input: { code: string; redirect?: string }): Promise<{ error: string }> {
  const code = input.code.replace(/\D/g, '');
  if (code.length !== 6) return { error: 'Type all six numbers from the email.' };
  const waiting = await whoGavePassword();
  if (!waiting) return { error: START_AGAIN };
  const wait = await tooMany([
    ['codePerPerson', waiting.id],
    ['codePerAddress', await visitorAddress()],
  ]);
  if (wait) return { error: wait };

  try {
    const result = await checkCode(waiting.id, code);
    if (result !== 'right') return { error: result === 'wrong' ? 'That code is not right. Check the newest email from us, and type all six numbers.' : 'That code has expired or been tried too many times. Ask for a new one below.' };

    const person = await profileById(waiting.id);
    if (!person) return { error: START_AGAIN };
    const { data: link, error: noLink } = await createAdminClient().auth.admin.generateLink({ type: 'magiclink', email: person.email });
    if (noLink || link.user?.id !== person.id) throw new Error(noLink?.message ?? 'The link was for someone else');
    const supabase = await createServerClient();
    const { data, error } = await supabase.auth.verifyOtp({ type: link.properties.verification_type as 'magiclink', token_hash: link.properties.hashed_token });
    if (error) throw error;
    const { error: notApproved } = await approveSession(data.session);
    if (notApproved) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new Error(notApproved);
    }
    // The code came by email, so it also shows that the address is theirs.
    if (!person.isVerified) {
      await markVerified(person.id);
      after(() => sendWelcome(person.id));
    }
    await forgetPassword();
  } catch (error) {
    console.error('[sign-in] The code was right but the session did not open:', error);
    return { error: 'The code was right, but we could not sign you in. Ask for a new code and try again.' };
  }
  redirect(safeRedirectPath(input.redirect) ?? '/dashboard');
}

export async function sendSignInCodeAgain(): Promise<{ success: true } | { success: false; error: string }> {
  const waiting = await whoGavePassword();
  if (!waiting) return { success: false, error: START_AGAIN };
  const wait = await tooMany([['codeEmails', await visitorAddress()]]);
  if (wait) return { success: false, error: wait };
  try {
    const { error } = await emailCode(waiting.id);
    return error ? { success: false, error } : { success: true };
  } catch (error) {
    console.error('[sign-in] A new code was not sent:', error);
    return { success: false, error: 'Something went wrong. Please try again.' };
  }
}
