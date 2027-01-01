import type { Metadata } from 'next';
import { LinkButton } from '@/components/marketing/link-button';
import { isRightToken, userIdOf } from '@/lib/auth/finish-link';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { profileById } from '@/lib/data/profiles';
import { FinishForm } from './finish-form';

export const metadata: Metadata = { title: 'Choose a password', referrer: 'no-referrer' };

/** Reached from the ticket, course and invite emails. Opening it changes nothing, so a mail scanner does no harm. */
export default async function FinishAccountPage({ searchParams }: { searchParams: Promise<{ t?: string; next?: string }> }): Promise<React.ReactElement> {
  const { t: token = '', next: wanted } = await searchParams;
  const next = safeRedirectPath(wanted) ?? undefined;
  const id = userIdOf(token);
  const person = id ? await profileById(id) : null;

  if (!person || !isRightToken(token, person)) {
    return (
      <>
        <h1>This link does not work</h1>
        <p className="mu-lead">Use the button in your newest email from us. If that does not work either, we can email you a new link.</p>
        <LinkButton href="/reset-password" label="Email me a new link" />
      </>
    );
  }
  if (person.isVerified) {
    return (
      <>
        <h1>Your account is ready</h1>
        <p className="mu-lead">You have already chosen a password. Sign in as {person.email} to carry on.</p>
        <LinkButton href={`/sign-in${next ? `?redirect=${encodeURIComponent(next)}` : ''}`} label="Sign in" />
      </>
    );
  }
  return (
    <>
      <h1>Choose a password</h1>
      <p className="mu-lead">Your {next?.startsWith('/dashboard/learning') ? 'course' : 'ticket'} is waiting. This is the last step{person.name ? `, ${person.name.split(' ')[0]}` : ''}.</p>
      <FinishForm token={token} email={person.email} needsName={!person.name?.trim()} next={next} />
    </>
  );
}
