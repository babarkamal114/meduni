'use server';

import { createServerClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { signUpSchema, formatZodFieldErrors } from '@/lib/validations/auth';
import { redirect } from 'next/navigation';
import { issueCode } from '@/lib/auth/email-code';
import { sendCode } from '@/lib/email/workflows';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { setPendingEmail } from '@/lib/auth/pending-email';
import { isEmailBlocked } from '@/lib/auth/blocked-emails';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';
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
  const wait = await tooMany([['signUp', await visitorAddress()]]);
  if (wait) return { success: false, error: wait };
  if (!(await passesHumanCheck(formData.get('human')))) {
    return { success: false, error: 'We could not confirm you are a person. Complete the check and try again.' };
  }
  if (await isEmailBlocked(validation.data.email)) {
    return { success: false, error: 'We cannot create an account with this email. If that seems wrong, contact us.' };
  }

  const redirectTo = safeRedirectPath(formData.get('redirect'));

  const next = `/verify-email${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`;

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
      error: /already (been )?registered/i.test(error.message) ? 'There is already an account with this email. Sign in instead. If you bought a ticket and never chose a password, use “Forgotten your password?” on the sign-in page.' : error.message || 'Failed to create account. Please try again.',
    };
  }

  // Supabase answers with an empty identity list when the email already has an
  // account. Look the same from outside, but do not email that person again.
  if (data.user && data.user.identities?.length === 0) {
    await setPendingEmail(email);
    redirect(next);
  }

  if (data.user) {
    try {
      const admin = createAdminClient();
      // New accounts start with news emails switched on in the database, so record what they chose.
      const { error: newsError } = await (admin as any)
        .from('email_preferences')
        .upsert({ user_id: data.user.id, marketing_emails: formData.get('news') === 'on', updated_at: new Date().toISOString() });
      if (newsError) console.error('[register] Could not save the news choice:', newsError.message);
      const issued = await issueCode(data.user.id);
      if ('code' in issued) await sendCode({ id: data.user.id, email, name: full_name ?? null }, issued.code);
      else console.error('[register] No code was made:', issued.error);
    } catch (err) {
      console.error('[register] Post-signup processing failed (user was still created):', err);
    }

    await setPendingEmail(email);
    redirect(next);
  }

  return { success: true };
}

