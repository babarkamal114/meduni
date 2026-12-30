import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';
import { UpdatePasswordForm } from './update-password-form';

export const metadata: Metadata = { title: 'Choose a new password' };

/** Reached from the link in the reset email. The link is only used up when the new password is saved. */
export default async function UpdatePasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }): Promise<React.ReactElement> {
  const { token } = await searchParams;
  if (token) {
    return (
      <>
        <h1>Choose a new password</h1>
        <p className="mu-lead">You will be signed in on this device once it is saved.</p>
        <UpdatePasswordForm token={token} />
      </>
    );
  }
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect('/reset-password?error=expired');
  return (
    <>
      <h1>Choose a new password</h1>
      <p className="mu-lead">For {data.user.email}. You will stay signed in on this device.</p>
      <UpdatePasswordForm />
    </>
  );
}
