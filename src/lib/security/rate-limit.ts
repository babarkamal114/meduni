import { createHmac } from 'crypto';
import { headers } from 'next/headers';
import { isNotThere } from '@/lib/data/enrolments';
import { createAdminClient } from '@/lib/supabase/admin';
import { addressIn } from './address';
import { LIMITS, type LimitName } from './limits';
import { countInMemory } from './memory-counter';

/** Addresses and emails are scrambled, so the table never shows who tried what. */
const scramble = (name: string, who: string): string => `${name}:${createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').update(`${name}:${who}`).digest('hex').slice(0, 32)}`;

let hasWarned = false;

/**
 * Counts one try. Gives 0 when it is allowed, or the seconds left to wait. Counted in the database, so it
 * holds however many servers there are. If the database cannot count, this server's own memory still does.
 */
export async function secondsToWait(name: LimitName, who: string): Promise<number> {
  const { most, seconds } = LIMITS[name];
  const key = scramble(name, who);
  const wait = countInMemory(key, most, seconds);
  if (wait) return wait;
  try {
    const { data, error } = await (createAdminClient() as any).rpc('count_try', { p_key: key, p_most: most, p_seconds: seconds });
    if (error) throw error;
    return Number(data) || 0;
  } catch (error) {
    const { code, message } = error as { code?: string; message?: string };
    const isMissing = code === 'PGRST202' || isNotThere({ code });
    if (!isMissing || !hasWarned) console.error('[limits] Counting in memory only:', isMissing ? 'run the sign-in codes and rate limits migration' : message);
    hasWarned ||= isMissing;
    return 0;
  }
}

export async function visitorAddress(): Promise<string> {
  return addressIn(await headers());
}

/** "a minute", "12 minutes", "2 hours" */
export function sayWait(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes <= 1) return 'a minute';
  return minutes < 90 ? `${minutes} minutes` : `${Math.ceil(minutes / 60)} hours`;
}

/** The first limit that has been reached, as a sentence to show, or null when it is fine to go on. */
export async function tooMany(checks: [name: LimitName, who: string][]): Promise<string | null> {
  const waits = await Promise.all(checks.map(([name, who]) => secondsToWait(name, who)));
  const longest = Math.max(...waits);
  return longest ? `That is a lot of tries in a short time. Wait ${sayWait(longest)}, then try again.` : null;
}

/** The answer for an address that has asked too often. */
export const refuseFor = (seconds: number): Response =>
  Response.json({ error: `Too many requests. Wait ${sayWait(seconds)}, then try again.` }, { status: 429, headers: { 'Retry-After': String(seconds), 'Cache-Control': 'no-store' } });
