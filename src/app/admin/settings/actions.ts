'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { updateSiteSetting, type PricingConfig } from '@/lib/data/settings';
import { formatZodFieldErrors } from '@/lib/validations/admin';
import type { AdminActionResult } from '@/types/actions';

const pricingSchema = z.object({
  min_price: z.number(),
  max_price: z.number(),
  default_price: z.number('Enter a price in pounds').min(0.3, 'Stripe cannot take less than £0.30').max(5000, 'Check the price'),
  display_text: z.string().trim().min(1, 'Add a headline price').max(60, 'Keep this under 60 characters'),
  description: z.string().trim().min(1, 'Add a description').max(500, 'Keep this under 500 characters'),
});

export async function updatePricingSettings(input: PricingConfig): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = pricingSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: 'Some details need fixing.', fieldErrors: formatZodFieldErrors(parsed.error) };
  const { success } = await updateSiteSetting('pricing', parsed.data);
  if (!success) return { success: false, error: 'It could not be saved. Try again.' };
  revalidatePath('/', 'layout');
  return { success: true };
}
