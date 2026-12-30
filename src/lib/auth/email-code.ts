import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Six-digit codes that prove someone owns their email address. Only a scrambled copy is stored, as
 * "code:<wrong tries>:<salt>:<scrambled code>" in the table that used to hold verification links.
 */
const DAY_MS = 24 * 60 * 60_000;
const TRIES = 5;
const WAIT_MS = 60_000;
const PER_DAY = 12;

const scramble = (userId: string, salt: string, code: string): string =>
  createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').update(`${userId}:${salt}:${code}`).digest('hex');

const table = (): any => (createAdminClient() as any).from('email_verification_tokens');

/** `isRecent` means one was sent moments ago, and it still works. */
export type IssuedCode = { code: string } | { error: string; isRecent?: boolean };

/** Makes a new code and cancels the ones before it. */
export async function issueCode(userId: string, minutes = 60): Promise<IssuedCode> {
  const now = Date.now();
  const { data, error } = await table()
    .select('created_at')
    .eq('user_id', userId)
    .gte('created_at', new Date(now - DAY_MS).toISOString())
    .order('created_at', { ascending: false });
  if (error) return { error: 'We could not make a code. Please try again.' };
  const recent = data as { created_at: string }[];
  if (recent[0] && now - new Date(recent[0].created_at).getTime() < WAIT_MS) return { error: 'We sent a code less than a minute ago. Give it a moment to arrive.', isRecent: true };
  // Old codes are kept for a day, so that asking again and again does not buy endless guesses.
  if (recent.length >= PER_DAY) return { error: 'You have asked for a lot of codes today. Try again tomorrow, or email us for help.' };

  await table().update({ expires_at: new Date(now).toISOString() }).eq('user_id', userId).gt('expires_at', new Date(now).toISOString());
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const salt = randomBytes(8).toString('hex');
  const { error: failed } = await table().insert({ user_id: userId, token: `code:0:${salt}:${scramble(userId, salt, code)}`, expires_at: new Date(now + minutes * 60_000).toISOString() });
  return failed ? { error: 'We could not make a code. Please try again.' } : { code };
}

/** For a code that was made but could not be sent. */
export const cancelCodes = async (userId: string): Promise<void> => void (await table().delete().eq('user_id', userId).gt('expires_at', new Date().toISOString()));

export type CodeCheck = 'right' | 'wrong' | 'expired';

export async function checkCode(userId: string, code: string): Promise<CodeCheck> {
  const { data } = await table()
    .select('id, token')
    .eq('user_id', userId)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const [kind, tries, salt, stored] = (data?.token as string | undefined)?.split(':') ?? [];
  if (kind !== 'code' || Number(tries) >= TRIES) return 'expired';

  // Count the try before looking at the answer. Only one of several guesses made at once gets through.
  const { data: counted } = await table()
    .update({ token: `code:${Number(tries) + 1}:${salt}:${stored}` })
    .eq('id', data.id)
    .eq('token', data.token)
    .select('id');
  if (!counted?.length) return 'wrong';

  const [given, right] = [Buffer.from(scramble(userId, salt, code)), Buffer.from(stored)];
  if (given.length !== right.length || !timingSafeEqual(given, right)) return Number(tries) + 1 >= TRIES ? 'expired' : 'wrong';
  await table().delete().eq('user_id', userId);
  return 'right';
}
