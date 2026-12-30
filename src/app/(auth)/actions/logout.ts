'use server';

import { forgetSession } from '@/lib/auth/approved-session';
import { forgetPassword } from '@/lib/auth/password-step';
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function logoutAction(): Promise<void> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getSession();
    await supabase.auth.signOut();
    await forgetSession(data.session?.access_token);
  }
  await forgetPassword();
  redirect('/sign-in');
}

