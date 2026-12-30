import { redirect } from 'next/navigation';
import { getUser } from './getUser';

export async function requireUser() {
  const user = await getUser();

  if (!user) {
    redirect('/sign-in');
  }

  // Someone who was signed in before they confirmed their email can stay, and the dashboard asks them to.
  // Until the sign-in codes migration has been run, there is no telling them from a brand new sign-up.
  if (!user.email_verified_at && !user.hasGivenCode) {
    redirect('/verify-email');
  }

  return user;
}

