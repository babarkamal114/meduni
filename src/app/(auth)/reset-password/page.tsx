import type { Metadata } from 'next';
import { ResetPasswordForm } from './reset-password-form';

export const metadata: Metadata = { title: 'Reset your password' };

interface PageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: PageProps): Promise<React.ReactElement> {
  const { error } = await searchParams;
  return (
    <>
      <h1>Reset your password</h1>
      <p className="mu-lead">Tell us your email address and we will send you a link to choose a new one.</p>
      {error ? (
        <p role="alert" className="app-notice is-error">
          That link has expired or has already been used. Ask for a new one below, and open it in this browser.
        </p>
      ) : null}
      <ResetPasswordForm />
    </>
  );
}
