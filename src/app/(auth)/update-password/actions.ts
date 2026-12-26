'use server';

import { redirect } from 'next/navigation';
import { createServerClient } from '@/lib/supabase/server';
import { newPasswordSchema } from '@/lib/validations/auth';

export async function updatePassword(password: string): Promise<{ error: string }> {
  const parsed = newPasswordSchema.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { error: 'This reset link has expired. Ask for a new one.' };

  const { error } = await supabase.auth.updateUser({ password: parsed.data });
  if (error) return { error: error.message };
  redirect('/dashboard?password=updated');
}
