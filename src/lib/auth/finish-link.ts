import { createHmac, timingSafeEqual } from 'crypto';
import { siteConfig } from '@/config/site';

/**
 * The link that lets someone who bought something, or was invited, without an account choose a password. It arrives by
 * email, so using it also proves the address is theirs. It stops working once the account is ready,
 * or if the email on the account changes.
 */
const sign = (userId: string, email: string): string =>
  createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').update(`finish-account:${userId}:${email.toLowerCase()}`).digest('base64url');

export const finishUrl = (user: { id: string; email: string }, next: string): string =>
  `${siteConfig.url}/finish-account?t=${user.id}.${sign(user.id, user.email)}&next=${encodeURIComponent(next)}`;

export const userIdOf = (token: string): string | null => /^([0-9a-z-]{1,64})\.[\w-]{43}$/i.exec(token)?.[1] ?? null;

export function isRightToken(token: string, user: { id: string; email: string }): boolean {
  const [given, right] = [Buffer.from(token), Buffer.from(`${user.id}.${sign(user.id, user.email)}`)];
  return given.length === right.length && timingSafeEqual(given, right);
}
