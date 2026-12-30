'use server';

import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { approveSession } from '@/lib/auth/approved-session';
import { getUser } from '@/lib/auth/getUser';
import { sendPasswordChanged } from '@/lib/email/workflows';
import { markVerified } from '@/lib/data/profiles';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
import { createServerClient } from '@/lib/supabase/server';
import { newPasswordSchema } from '@/lib/validations/auth';

/** `isLinkUsed` means the link worked and has signed them in, so the next try must not send it again. */
export async function updatePassword(password: string, token?: string): Promise<{ error: string; isLinkUsed?: boolean }> {
  const parsed = newPasswordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const wait = await tooMany([['newPassword', await visitorAddress()]]);
  if (wait) return { error: wait };
  const supabase = await createServerClient();
  if (token) {
    const { data: opened, error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: token });
    if (error) return { error: 'This link has expired or has already been used. Ask for a new one.' };
    // The link came by email, so it does the same job as a code.
    await approveSession(opened.session);
  }
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: 'This link has expired. Ask for a new one.' };
  // The link came by email, so using it also shows that the address is theirs.
  if (token) await markVerified(data.user.id);

  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { error: error.message, isLinkUsed: Boolean(token) };
  const { id, email } = data.user;
  const name = (await getUser())?.full_name ?? null;
  if (email) after(() => sendPasswordChanged({ id, email, name }));
  redirect('/dashboard?password=updated');
}
