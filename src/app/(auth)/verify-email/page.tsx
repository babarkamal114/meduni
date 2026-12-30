import type { Metadata } from 'next';
import { redirect as goTo } from 'next/navigation';
import { getUser } from '@/lib/auth/getUser';
import { getPendingEmail, maskEmail } from '@/lib/auth/pending-email';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { CodeForm } from '@/components/auth/code-form';

export const metadata: Metadata = { title: 'Confirm your email' };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }): Promise<React.ReactElement> {
  const [user, params] = await Promise.all([getUser(), searchParams]);
  const redirect = safeRedirectPath(params.redirect) ?? undefined;
  if (user?.email_verified_at) goTo(redirect ?? '/dashboard');
  const email = user?.email ?? (await getPendingEmail());
  return (
    <>
      <h1>Confirm your email</h1>
      <p className="mu-lead">{email ? `We sent a six-digit code to ${maskEmail(email)}. It works for one hour.` : 'Type the six-digit code from our email.'}</p>
      <CodeForm purpose="confirm" knowsEmail={Boolean(email)} redirect={redirect} />
      <p className="auth-hint">Not there after a few minutes? Look in your spam folder. University inboxes can take longer to let a new sender through.</p>
    </>
  );
}
