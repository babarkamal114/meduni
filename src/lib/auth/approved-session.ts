import type { Session } from '@supabase/supabase-js';
import { isNotThere } from '@/lib/data/enrolments';
import { createAdminClient } from '@/lib/supabase/admin';

/**
 * Sessions that got past the code sent by email. A password alone also makes a session, for anyone who
 * calls Supabase directly, so the site only trusts the ones listed here.
 */
const table = (): any => (createAdminClient() as any).from('approved_sessions');

/** Which session a token belongs to. Only use this on a token that Supabase has just checked. */
export function sessionIdOf(accessToken: string | undefined): string | null {
  try {
    return JSON.parse(Buffer.from(accessToken?.split('.')[1] ?? '', 'base64url').toString()).session_id ?? null;
  } catch {
    return null;
  }
}

/** "unknown" means the migration has not been run, so there is no list to look in yet. */
export async function readApproval(userId: string, accessToken: string | undefined): Promise<'yes' | 'no' | 'unknown'> {
  const id = sessionIdOf(accessToken);
  const { data, error } = await table().select('session_id').eq('session_id', id ?? '00000000-0000-0000-0000-000000000000').eq('user_id', userId).maybeSingle();
  if (error && isNotThere(error)) return 'unknown';
  if (error) console.error('[sign-in] The session could not be checked:', error.message);
  return data ? 'yes' : 'no';
}

/** Call this only once someone has shown that the email is theirs. */
export async function approveSession(session: Session | null): Promise<{ error: string | null }> {
  const id = sessionIdOf(session?.access_token);
  if (!session || !id) return { error: 'There is no session to approve' };
  const { error } = await table().insert({ session_id: id, user_id: session.user.id });
  return { error: !error || error.code === '23505' || isNotThere(error) ? null : error.message };
}

export async function forgetSession(accessToken: string | undefined): Promise<void> {
  const id = sessionIdOf(accessToken);
  if (id) await table().delete().eq('session_id', id);
}
