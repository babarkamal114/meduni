import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { createClient, type AuthError } from '@supabase/supabase-js';

/** Remembers, for ten minutes, that this browser gave the right password and is waiting for the code. */
const NAME = 'meduni_sign_in';
export const CODE_MINUTES = 10;

interface Waiting {
  id: string;
  email: string;
}

const sign = (text: string): string => createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').update(`password-step:${text}`).digest('base64url');

export async function rememberPassword(person: Waiting): Promise<void> {
  // The sign-in lasts a little longer than the code, so there is time to ask for another.
  const seconds = 3 * CODE_MINUTES * 60;
  const text = Buffer.from(JSON.stringify({ ...person, until: Date.now() + seconds * 1000 })).toString('base64url');
  (await cookies()).set(NAME, `${text}.${sign(text)}`, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: seconds });
}

export async function whoGavePassword(): Promise<Waiting | null> {
  const [text, given] = (await cookies()).get(NAME)?.value.split('.') ?? [];
  if (!text || !given) return null;
  const [a, b] = [Buffer.from(given), Buffer.from(sign(text))];
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const { id, email, until } = JSON.parse(Buffer.from(text, 'base64url').toString()) as Waiting & { until: number };
  return until > Date.now() ? { id, email } : null;
}

export const forgetPassword = async (): Promise<void> => void (await cookies()).delete(NAME);

/** Checks a password without signing anyone in on this browser. */
export async function checkPassword(email: string, password: string): Promise<{ userId: string | null; error: AuthError | null }> {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (data.session) await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  return { userId: data.user?.id ?? null, error };
}
