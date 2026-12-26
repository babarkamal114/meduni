import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/getUser';
import { getPendingEmail, maskEmail } from '@/lib/auth/pending-email';
import { ResendLink } from './resend-link';

export const metadata: Metadata = { title: 'Check your email' };

export default async function VerifyEmailPage(): Promise<React.ReactElement> {
  const user = await getUser();
  if (user?.email_verified_at) redirect('/dashboard');
  const email = user?.email ?? (await getPendingEmail());
  return (
    <>
      <h1>Check your email</h1>
      <p className="mu-lead">
        {email ? `We sent a link to ${maskEmail(email)}.` : 'We sent you a verification link.'} Open it to finish setting up your account.
      </p>
      <ul className="mu-list">
        <li>The link works for 24 hours.</li>
        <li>If it is not there in a few minutes, look in your spam folder.</li>
        <li>University inboxes can take longer to let new senders through.</li>
      </ul>
      <ResendLink />
    </>
  );
}
