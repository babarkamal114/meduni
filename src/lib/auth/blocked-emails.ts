import { createHmac } from 'crypto';
import { getSiteSetting, updateSiteSetting } from '@/lib/data/settings';

/**
 * Emails that may not sign up. site_settings can be read by anyone, so only a
 * keyed fingerprint of each address is kept, never the address.
 */
const KEY = 'blocked_emails';

function fingerprint(email: string): string {
  return createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '')
    .update(email.trim().toLowerCase())
    .digest('hex')
    .slice(0, 32);
}

async function read(): Promise<string[]> {
  const saved = await getSiteSetting<string[]>(KEY);
  return Array.isArray(saved) ? saved : [];
}

export async function countBlockedEmails(): Promise<number> {
  return (await read()).length;
}

export async function isEmailBlocked(email: string): Promise<boolean> {
  return (await read()).includes(fingerprint(email));
}

export async function blockEmails(emails: string[]): Promise<boolean> {
  return (await updateSiteSetting(KEY, [...new Set([...(await read()), ...emails.map(fingerprint)])])).success;
}

/** False when the address was not on the list. */
export async function unblockEmail(email: string): Promise<boolean> {
  const list = await read();
  const mark = fingerprint(email);
  return list.includes(mark) && (await updateSiteSetting(KEY, list.filter((item) => item !== mark))).success;
}
