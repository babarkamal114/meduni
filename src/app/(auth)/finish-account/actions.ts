'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { approveSession } from '@/lib/auth/approved-session';
import { isRightToken, userIdOf } from '@/lib/auth/finish-link';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { markVerified, profileById } from '@/lib/data/profiles';
import { sendWelcome } from '@/lib/email/workflows';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerClient } from '@/lib/supabase/server';
import { newPasswordSchema, personNameSchema } from '@/lib/validations/auth';

/** Sets the first password on an account made by a sale or an invite, and signs them in. */
export async function finishAccount(input: { token: string; password: string; name?: string; next?: string }): Promise<{ error: string; isName?: boolean }> {
  const name = input.name === undefined ? null : personNameSchema.safeParse(input.name);
  if (name && !name.success) return { error: name.error.issues[0].message, isName: true };
  const password = newPasswordSchema.safeParse(input.password);
  if (!password.success) return { error: password.error.issues[0].message };
  const wait = await tooMany([['newPassword', await visitorAddress()]]);
  if (wait) return { error: wait };
  const next = safeRedirectPath(input.next) ?? '/dashboard';
  const signIn = `/sign-in?verified=1&redirect=${encodeURIComponent(next)}`;
  let to = next;
  try {
    const id = userIdOf(input.token);
    const person = id ? await profileById(id) : null;
    if (!person || !isRightToken(input.token, person)) return { error: 'This link does not work any more. Use the one in your newest email from us.' };
    if (person.isVerified) return { error: 'This account already has a password. Sign in with it, or reset it from the sign-in page.' };

    // Someone who was invited has no name yet. One that is already there is never replaced from here.
    if (!person.name?.trim()) {
      if (!name) return { error: 'Refresh this page, then add your name.' };
      const { error: noName } = await (createAdminClient() as any).from('profiles').update({ full_name: name.data }).eq('id', person.id);
      if (noName) throw new Error(noName.message);
    }
    const { error } = await createAdminClient().auth.admin.updateUserById(person.id, { password: password.data, email_confirm: true });
    if (error) return { error: error.message };
    const { error: unsaved } = await markVerified(person.id);
    if (unsaved) throw new Error(unsaved);
    after(() => sendWelcome(person.id));

    const supabase = await createServerClient();
    const { data: opened, error: notIn } = await supabase.auth.signInWithPassword({ email: person.email, password: password.data });
    // Anyone who got into this account before its owner did is signed out.
    if (notIn) to = signIn;
    else {
      // Their link came by email, so it does the same job as a code.
      await approveSession(opened.session);
      await supabase.auth.signOut({ scope: 'others' });
    }
  } catch (error) {
    console.error('[finish] The account was not finished:', error);
    return { error: 'Something went wrong on our side. Please try again.' };
  }
  redirect(to);
}
