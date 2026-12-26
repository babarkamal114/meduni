import { cookies } from 'next/headers';

/** Remembers which address is waiting to be verified, so the link can be re-sent without a session. */
const NAME = 'meduni_verify_email';

export async function setPendingEmail(email: string): Promise<void> {
  (await cookies()).set(NAME, email, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 });
}

export async function getPendingEmail(): Promise<string | null> {
  return (await cookies()).get(NAME)?.value ?? null;
}

export function maskEmail(email: string): string {
  const [name, domain] = email.split('@');
  if (!domain) return email;
  return `${name.slice(0, 2)}${'•'.repeat(Math.max(name.length - 2, 1))}@${domain}`;
}
