'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { SAMPLES, sampleInvoice } from '@/lib/email/catalogue';
import { canSendEmail, deliver } from '@/lib/email/send';
import { invoicePdf } from '@/lib/pdf/invoice-document';
import type { AdminActionResult } from '@/types/actions';

/** Sends one of the samples to the admin who asked, and nobody else. */
export async function sendTest(id: string): Promise<AdminActionResult> {
  const me = await requireAdmin();
  const sample = SAMPLES.find((item) => item.id === id);
  if (!sample) return { success: false, error: 'That email does not exist.' };
  if (!canSendEmail()) return { success: false, error: 'No email service is set up yet. Add the Microsoft keys and restart.' };
  const email = sample.make();
  const result = await deliver({
    to: me.email,
    userId: me.id,
    kind: `test: ${id}`,
    email: { ...email, subject: `Test: ${email.subject}` },
    attachments: id === 'ticket' ? [{ name: 'MedUni-invoice-sample.pdf', type: 'application/pdf', content: await invoicePdf(sampleInvoice()) }] : undefined,
  });
  revalidatePath('/admin/emails');
  if (!result.ok) return { success: false, error: result.error ?? 'It could not be sent.' };
  return { success: true, notice: result.error ?? `Sent to ${me.email} with ${result.provider === 'microsoft' ? 'Microsoft' : 'Resend'}.` };
}
