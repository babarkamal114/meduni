import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';

/** Remembers the payments started in this browser, so that only the buyer can open the page that follows. */
const NAME = 'meduni_order';
const KEEP = 5;

const sign = (ids: string): string => createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').update(`order:${ids}`).digest('base64url');

/** Newest first. */
export async function readOrders(): Promise<string[]> {
  const [ids, signature] = ((await cookies()).get(NAME)?.value ?? '').split('.');
  if (!ids || !signature) return [];
  const [given, right] = [Buffer.from(signature), Buffer.from(sign(ids))];
  return given.length === right.length && timingSafeEqual(given, right) ? ids.split('-') : [];
}

export async function rememberOrder(id: string): Promise<void> {
  const ids = [id, ...(await readOrders()).filter((earlier) => earlier !== id)].slice(0, KEEP).join('-');
  (await cookies()).set(NAME, `${ids}.${sign(ids)}`, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 24 * 60 * 60 });
}
