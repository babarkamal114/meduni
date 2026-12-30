import type { Metadata } from 'next';
import { redirect as goTo } from 'next/navigation';
import { AuthForm } from '@/components/forms/auth-form';
import { getUser } from '@/lib/auth/getUser';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { loginAction } from '../actions/login';

export const metadata: Metadata = { title: 'Sign in' };

interface SignInPageProps {
  searchParams: Promise<{ redirect?: string; verified?: string; error?: string }>;
}

const PROBLEMS: Record<string, string> = {
  missing_token: 'That verification link is incomplete. Copy the whole link from the email.',
  invalid_or_expired: 'That verification link has expired. Sign in and we will send you a code instead.',
  verification_failed: 'Your email could not be verified. Please try the link again.',
};

export default async function SignInPage({ searchParams }: SignInPageProps): Promise<React.ReactElement> {
  const [params, user] = await Promise.all([searchParams, getUser()]);
  const redirect = safeRedirectPath(params.redirect);
  if (user?.email_verified_at || user?.hasGivenCode) goTo(redirect ?? '/dashboard');

  return (
    <>
      <h1>{params.verified === '1' ? 'Email verified' : 'Welcome back'}</h1>
      <p className="mu-lead">
        {params.verified === '1' ? 'Sign in to open your dashboard.' : redirect?.startsWith('/webinars') ? 'Sign in to get your ticket.' : 'Sign in to carry on learning.'}
      </p>
      {params.error ? (
        <p role="alert" className="app-notice is-error">
          {PROBLEMS[params.error] ?? 'Something went wrong. Please try again.'}
        </p>
      ) : null}
      <AuthForm action={loginAction} mode="signin" redirect={redirect} />
    </>
  );
}
