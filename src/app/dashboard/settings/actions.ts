'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { sendPasswordChanged } from '@/lib/email/workflows';
import { createServerClient } from '@/lib/supabase/server';
import { getUser } from '@/lib/auth/getUser';
import { checkPassword } from '@/lib/auth/password-step';
import { tooMany } from '@/lib/security/rate-limit';
import { newPasswordSchema, personNameSchema } from '@/lib/validations/auth';
import { updateEmailPreferences as updatePrefsDb } from '@/lib/data/email-preferences';

const updateProfileSchema = z.object({
  full_name: personNameSchema,
});

export async function updateProfile(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const user = await getUser();
  if (!user) return { success: false, error: 'Not authenticated' };

  const result = updateProfileSchema.safeParse({
    full_name: formData.get('full_name'),
  });

  if (!result.success) {
    return { success: false, error: result.error.issues[0]?.message ?? 'Invalid input' };
  }

  const supabase = await createServerClient();
  const { error } = await (supabase as any)
    .from('profiles')
    .update({ full_name: result.data.full_name, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (error) return { success: false, error: error.message };
  revalidatePath('/dashboard', 'layout');
  return { success: true };
}

export async function changePassword(
  current: string,
  next: string
): Promise<{ success: boolean; field?: 'current' | 'next'; error?: string }> {
  const user = await getUser();
  if (!user) return { success: false, error: 'Your session has ended. Sign in again.' };
  const parsed = newPasswordSchema.safeParse(next);
  if (!parsed.success) return { success: false, field: 'next', error: parsed.error.issues[0].message };

  const wait = await tooMany([['changePassword', user.id]]);
  if (wait) return { success: false, field: 'current', error: wait };

  // Checked on the side, so that this session stays the one that got past the email code.
  const { error: wrong } = await checkPassword(user.email, current);
  if (wrong) return { success: false, field: 'current', error: 'That is not your current password.' };
  const supabase = await createServerClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { success: false, field: 'next', error: error.message };
  after(() => sendPasswordChanged({ id: user.id, email: user.email, name: user.full_name }));
  return { success: true };
}

export async function updateEmailPreferences(
  formData: FormData
): Promise<{ success: boolean; error?: string }> {
  const user = await getUser();
  if (!user) return { success: false, error: 'Not authenticated' };

  const marketingEmails = formData.get('marketing_emails') === 'on';
  const purchaseEmails = formData.get('purchase_emails') === 'on';

  const { error } = await updatePrefsDb(user.id, {
    marketing_emails: marketingEmails,
    purchase_emails: purchaseEmails,
  });

  if (error) return { success: false, error };
  return { success: true };
}
