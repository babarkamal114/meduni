import type { Metadata } from 'next';
import { redirect as goTo } from 'next/navigation';
import { CodeForm } from '@/components/auth/code-form';
import { getUser } from '@/lib/auth/getUser';
import { CODE_MINUTES, whoGavePassword } from '@/lib/auth/password-step';
import { maskEmail } from '@/lib/auth/pending-email';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';

export const metadata: Metadata = { title: 'Enter your code' };

export default async function SignInCodePage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }): Promise<React.ReactElement> {
  const [waiting, user, params] = await Promise.all([whoGavePassword(), getUser(), searchParams]);
  const redirect = safeRedirectPath(params.redirect) ?? undefined;
  if (user) goTo(redirect ?? '/dashboard');
  if (!waiting) goTo(`/sign-in${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`);
  return (
    <>
      <h1>Check your email</h1>
      <p className="mu-lead">
        We sent a six-digit code to {maskEmail(waiting.email)}. It works for {CODE_MINUTES} minutes.
      </p>
      <CodeForm purpose="sign-in" knowsEmail redirect={redirect} />
      <p className="auth-hint">Not there after a few minutes? Look in your spam folder. University inboxes can take longer to let a new sender through.</p>
    </>
  );
}
