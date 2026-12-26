'use server';

import { siteConfig } from '@/config/site';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { randomBytes } from 'crypto';
import { getPendingEmail } from '@/lib/auth/pending-email';
import { sendEmail } from '@/lib/email/resend';
import { getVerificationEmailHtml } from '@/lib/email/templates/verification-email';

export async function resendVerificationEmail(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const supabase = await createServerClient();
    const { data } = await supabase.auth.getUser();
    const email = data.user?.email ?? (await getPendingEmail());
    if (!email) {
      return { success: false, error: 'Sign in with your email and password first, then ask for a new link.' };
    }

    const admin = createAdminClient();
    const { data: row } = await (admin as any)
      .from('profiles')
      .select('id, email_verified_at, full_name')
      .eq('email', email)
      .maybeSingle();
    const profile = row as { id: string; email_verified_at: string | null; full_name: string | null } | null;
    // Say the same thing whether or not the account exists.
    if (!profile) return { success: true };
    const user = { id: data.user?.id ?? profile.id, email };

    if (profile.email_verified_at) {
      if (!data.user) return { success: true };
      return { success: false, error: 'Your email is already verified. You can sign in.' };
    }

    const { data: latest } = await (admin as any)
      .from('email_verification_tokens')
      .select('created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (latest && Date.now() - new Date(latest.created_at).getTime() < 60_000) {
      return { success: false, error: 'We sent a link less than a minute ago. Give it a moment to arrive.' };
    }

    await (admin as any)
      .from('email_verification_tokens')
      .delete()
      .eq('user_id', user.id);

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    await (admin as any).from('email_verification_tokens').insert({
      user_id: user.id,
      token,
      expires_at: expiresAt,
    });

    const appUrl = siteConfig.url;
    const verifyUrl = `${appUrl}/api/verify-email?token=${token}`;
    const from = process.env.RESEND_FROM || 'onboarding@resend.dev';

    const { success, error } = await sendEmail({
      to: user.email,
      subject: 'Verify your email – MedUni',
      html: getVerificationEmailHtml({
        verifyUrl,
        fullName: profile?.full_name ?? null,
      }),
      from,
    });

    if (!success) {
      console.error('[resend-verification] Email send failed:', error?.message);
      return { success: false, error: 'Failed to send email. Please try again in a moment.' };
    }

    return { success: true };
  } catch (err) {
    console.error('[resend-verification] Error:', err);
    return { success: false, error: 'Something went wrong. Please try again.' };
  }
}
