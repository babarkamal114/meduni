import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { EmailPreferencesRow } from '@/types/database';

export async function getEmailPreferences(userId: string): Promise<EmailPreferencesRow | null> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('email_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as EmailPreferencesRow;
}

export async function updateEmailPreferences(
  userId: string,
  prefs: { marketing_emails?: boolean; purchase_emails?: boolean },
): Promise<{ error: string | null }> {
  const supabase = await createServerClient();
  const { error } = await supabase
    .from('email_preferences')
    .upsert({
      user_id: userId,
      ...prefs,
      updated_at: new Date().toISOString(),
    } as never);
  return { error: error?.message ?? null };
}

export async function setMarketingOptOut(userId: string): Promise<{ error: string | null }> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('email_preferences')
    .upsert({
      user_id: userId,
      marketing_emails: false,
      updated_at: new Date().toISOString(),
    } as never);
  return { error: error?.message ?? null };
}

export interface MarketingRecipient {
  userId: string;
  email: string;
  fullName: string | null;
}

export async function getMarketingOptedInUsers(): Promise<MarketingRecipient[]> {
  const admin = createAdminClient() as any;
  const PAGE = 1000;
  const people: MarketingRecipient[] = [];
  // Supabase returns at most 1,000 rows at a time, so read until a short page.
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from('email_preferences')
      .select('user_id')
      .eq('marketing_emails', true)
      .order('user_id')
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const ids = (data as { user_id: string }[]).map((row) => row.user_id);
    for (let at = 0; at < ids.length; at += 100) {
      const { data: profiles, error: profileError } = await admin
        .from('profiles')
        .select('id, email, full_name')
        .in('id', ids.slice(at, at + 100));
      if (profileError) throw new Error(profileError.message);
      (profiles as { id: string; email: string; full_name: string | null }[]).forEach((profile) =>
        people.push({ userId: profile.id, email: profile.email, fullName: profile.full_name })
      );
    }
    if (ids.length < PAGE) return people;
  }
}
