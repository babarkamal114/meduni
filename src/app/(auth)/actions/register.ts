'use server';

import { siteConfig } from '@/config/site';
import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { signUpSchema, formatZodFieldErrors } from '@/lib/validations/auth';
import { redirect } from 'next/navigation';
import { randomBytes } from 'crypto';
import { sendEmail } from '@/lib/email/resend';
import { getWelcomeEmailHtml } from '@/lib/email/templates/welcome-email';
import { getVerificationEmailHtml } from '@/lib/email/templates/verification-email';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { setPendingEmail } from '@/lib/auth/pending-email';
import { isEmailBlocked } from '@/lib/auth/blocked-emails';
import { passesHumanCheck } from '@/lib/auth/human-check';
import type { AuthActionResult } from '@/types/actions';

export async function registerAction(
  formData: FormData
): Promise<AuthActionResult> {
  const rawData = {
    email: formData.get('email'),
    password: formData.get('password'),
    full_name: formData.get('full_name'),
  };

  const validation = signUpSchema.safeParse(rawData);

  if (!validation.success) {
    return {
      success: false,
      error: '',
      fieldErrors: formatZodFieldErrors(validation.error),
    };
  }

  // Bots fill in the hidden box, or send the form faster than anyone can type.
  const seconds = Number(formData.get('seconds'));
  if (formData.get('website') || !(seconds >= 3)) {
    return { success: false, error: 'That was too quick for us to check. Wait a few seconds and try again.' };
  }
  if (!(await passesHumanCheck(formData.get('human')))) {
    return { success: false, error: 'We could not confirm you are a person. Complete the check and try again.' };
  }
  if (await isEmailBlocked(validation.data.email)) {
    return { success: false, error: 'We cannot create an account with this email. If that seems wrong, contact us.' };
  }

  const redirectTo = safeRedirectPath(formData.get('redirect'));

  const { email, password, full_name } = validation.data;

  // Sign up with Supabase
  const supabase = await createServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: full_name || undefined,
      },
    },
  });

  if (error) {
    return {
      success: false,
      error: error.message || 'Failed to create account. Please try again.',
    };
  }

  // Supabase answers with an empty identity list when the email already has an
  // account. Look the same from outside, but do not email that person again.
  if (data.user && data.user.identities?.length === 0) {
    await setPendingEmail(email);
    redirect('/verify-email');
  }

  if (data.user) {
    try {
      const appUrl = siteConfig.url;
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const admin = createAdminClient();
      // New accounts start with news emails switched on in the database, so record what they chose.
      const { error: newsError } = await (admin as any)
        .from('email_preferences')
        .upsert({ user_id: data.user.id, marketing_emails: formData.get('news') === 'on', updated_at: new Date().toISOString() });
      if (newsError) console.error('[register] Could not save the news choice:', newsError.message);
      await (admin as any).from('email_verification_tokens').insert({
        user_id: data.user.id,
        token,
        expires_at: expiresAt,
      });

      const verifyUrl = `${appUrl}/api/verify-email?token=${token}${redirectTo ? `&redirect=${encodeURIComponent(redirectTo)}` : ''}`;

      const from = process.env.RESEND_FROM || 'onboarding@resend.dev';
      const welcomeResult = await sendEmail({
        to: email,
        subject: 'Welcome to MedUni',
        html: getWelcomeEmailHtml({ fullName: full_name }),
        from,
      });
      const verifyResult = await sendEmail({
        to: email,
        subject: 'Verify your email – MedUni',
        html: getVerificationEmailHtml({ verifyUrl, fullName: full_name ?? null }),
        from,
      });
      if (!welcomeResult.success || !verifyResult.success) {
        console.error('[register] Signup emails failed:', {
          welcome: welcomeResult.error?.message,
          verify: verifyResult.error?.message,
        });
      }
    } catch (err) {
      console.error('[register] Post-signup processing failed (user was still created):', err);
    }

    await setPendingEmail(email);
    redirect('/verify-email');
  }

  return { success: true };
}

