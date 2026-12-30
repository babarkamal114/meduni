import type { Metadata } from 'next';
import { redirect as goTo } from 'next/navigation';
import { AuthForm } from '@/components/forms/auth-form';
import { getUser } from '@/lib/auth/getUser';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { registerAction } from '../actions/register';

export const metadata: Metadata = { title: 'Create an account' };

interface SignUpPageProps {
  searchParams: Promise<{ redirect?: string }>;
}

export default async function SignUpPage({ searchParams }: SignUpPageProps): Promise<React.ReactElement> {
  const [params, user] = await Promise.all([searchParams, getUser()]);
  const redirect = safeRedirectPath(params.redirect);
  if (user?.email_verified_at || user?.hasGivenCode) goTo(redirect ?? '/dashboard');
  return (
    <>
      <h1>Create your account</h1>
      <p className="mu-lead">
        {redirect?.startsWith('/dashboard/learning')
          ? 'It is free, and opens every case study and free course.'
          : 'It is free, and keeps your tickets, replays and progress in one place.'}
      </p>
      <AuthForm action={registerAction} mode="signup" redirect={redirect} />
    </>
  );
}
