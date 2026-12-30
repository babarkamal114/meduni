'use server';

import { siteConfig } from '@/config/site';
import { canSendEmail, sentRecently } from '@/lib/email/send';
import { sendPasswordReset } from '@/lib/email/workflows';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerClient } from '@/lib/supabase/server';

/** Emails a link to choose a new password. Says the same thing whether or not there is an account. */
export async function requestPasswordReset(typed: string): Promise<{ success: boolean; error?: string }> {
  const email = typed.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { success: false, error: 'Please enter a valid email address.' };
  const wait = await tooMany([
    ['resetPerEmail', email],
    ['resetPerAddress', await visitorAddress()],
  ]);
  if (wait) return { success: false, error: wait };
  try {
    if (!canSendEmail()) {
      const supabase = await createServerClient();
      await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${siteConfig.url}/auth/callback?next=/update-password` });
      return { success: true };
    }
    const admin = createAdminClient();
    const { data: row } = await (admin as any).from('profiles').select('id, email, full_name').ilike('email', email.replace(/([\\%_])/g, '\\$1')).limit(1).maybeSingle();
    if (!row || (await sentRecently('password-reset', row.email, 60))) return { success: true };
    const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email: row.email });
    if (error || !data.properties?.hashed_token) throw new Error(error?.message ?? 'No link');
    // The link only opens a form. It is used up when the new password is saved, so a mail scanner that opens it first does no harm.
    await sendPasswordReset({ id: row.id, email: row.email, name: row.full_name }, `${siteConfig.url}/update-password?token=${encodeURIComponent(data.properties.hashed_token)}`);
  } catch (error) {
    console.error('[reset] The link was not sent:', error);
  }
  return { success: true };
}
