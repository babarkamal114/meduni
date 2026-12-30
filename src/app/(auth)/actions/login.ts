'use server';

import { createServerClient } from '@/lib/supabase/server';
import { signInSchema, formatZodFieldErrors } from '@/lib/validations/auth';
import { redirect } from 'next/navigation';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { setPendingEmail } from '@/lib/auth/pending-email';
import type { AuthActionResult } from '@/types/actions';

export async function loginAction(
  formData: FormData
): Promise<AuthActionResult> {
  const rawData = {
    email: formData.get('email'),
    password: formData.get('password'),
  };

  const validation = signInSchema.safeParse(rawData);

  if (!validation.success) {
    return {
      success: false,
      error: '',
      fieldErrors: formatZodFieldErrors(validation.error),
    };
  }

  const redirectTo = safeRedirectPath(formData.get('redirect')) ?? '/dashboard';

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      success: false,
      error: 'Sign-in is not configured.',
      fieldErrors: undefined,
    };
  }

  const supabase = await createServerClient();
  const { error } = await supabase.auth.signInWithPassword(validation.data);

  if (error?.code === 'email_not_confirmed' || /not confirmed/i.test(error?.message ?? '')) {
    await setPendingEmail(validation.data.email);
    redirect(`/verify-email?redirect=${encodeURIComponent(redirectTo)}`);
  }

  if (error) {
    return {
      success: false,
      error: /invalid login/i.test(error.message)
        ? 'That email and password do not match. Check both, or reset your password.'
        : error.message || 'We could not sign you in. Please try again.',
      fieldErrors: undefined,
    };
  }

  redirect(redirectTo);
}

