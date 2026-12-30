import { createAdminClient } from '@/lib/supabase/admin';

export interface Profile {
  id: string;
  email: string;
  name: string | null;
  /** False until they have shown that the email is theirs. */
  isVerified: boolean;
}

interface Row {
  id: string;
  email: string;
  full_name: string | null;
  email_verified_at: string | null;
}

const read = (): any => (createAdminClient() as any).from('profiles').select('id, email, full_name, email_verified_at');
const toProfile = (row: Row | null): Profile | null => row && { id: row.id, email: row.email, name: row.full_name, isVerified: Boolean(row.email_verified_at) };

/** Throws if the database cannot be read, so that "no answer" is never taken for "no account". */
async function one(query: any): Promise<Profile | null> {
  const { data, error } = await query.limit(1).maybeSingle();
  if (error) throw new Error(error.message);
  return toProfile(data);
}

export const profileById = (id: string): Promise<Profile | null> => one(read().eq('id', id));
export const profileByEmail = (email: string): Promise<Profile | null> => one(read().ilike('email', email.trim().replace(/([\\%_])/g, '\\$1')));

export async function markVerified(id: string): Promise<{ error: string | null }> {
  const { error } = await (createAdminClient() as any).from('profiles').update({ email_verified_at: new Date().toISOString() }).eq('id', id).is('email_verified_at', null);
  return { error: error?.message ?? null };
}
