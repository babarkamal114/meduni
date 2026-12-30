import type { ProductKind } from './paths';
import type { Product } from './products';
import { createAdminClient } from '@/lib/supabase/admin';

export interface Invoice {
  id: string;
  number: number;
  userId: string | null;
  webinarId: string | null;
  courseId: string | null;
  kind: ProductKind;
  paymentIntentId: string;
  description: string;
  detail: string;
  buyerName: string;
  buyerEmail: string;
  amountPence: number;
  refundedPence: number;
  issuedAt: string;
  refundedAt: string | null;
}

interface InvoiceRow {
  id: string;
  number: number;
  user_id: string | null;
  webinar_id: string | null;
  course_id?: string | null;
  kind?: ProductKind;
  payment_intent_id: string;
  description: string;
  detail: string | null;
  buyer_name: string;
  buyer_email: string;
  amount_pence: number;
  refunded_pence: number;
  issued_at: string;
  refunded_at: string | null;
}

const toInvoice = (row: InvoiceRow): Invoice => ({
  id: row.id,
  number: row.number,
  userId: row.user_id,
  webinarId: row.webinar_id,
  courseId: row.course_id ?? null,
  kind: row.kind ?? 'webinar',
  paymentIntentId: row.payment_intent_id,
  description: row.description,
  detail: row.detail ?? '',
  buyerName: row.buyer_name,
  buyerEmail: row.buyer_email,
  amountPence: row.amount_pence,
  refundedPence: row.refunded_pence,
  issuedAt: row.issued_at,
  refundedAt: row.refunded_at,
});

type NewInvoice = Pick<Invoice, 'paymentIntentId' | 'description' | 'detail' | 'buyerName' | 'buyerEmail' | 'amountPence'> & { userId: string; product: Pick<Product, 'kind' | 'id'> };

/** Makes the invoice for a payment, or returns the one it already has. Null when the database is not ready. */
export async function createInvoice({ product, ...invoice }: NewInvoice): Promise<Invoice | null> {
  const { data, error } = await (createAdminClient() as any).rpc('create_invoice', {
    p_user_id: invoice.userId,
    p_webinar_id: product.kind === 'webinar' ? product.id : null,
    ...(product.kind === 'course' && { p_course_id: product.id }),
    p_payment_intent_id: invoice.paymentIntentId,
    p_description: invoice.description,
    p_detail: invoice.detail,
    p_buyer_name: invoice.buyerName,
    p_buyer_email: invoice.buyerEmail,
    p_amount_pence: invoice.amountPence,
  });
  if (error) console.error('[orders] The invoice was not made:', error.message);
  const row = Array.isArray(data) ? data[0] : data;
  return row?.id ? toInvoice(row) : null;
}

export async function getInvoice(column: 'id' | 'payment_intent_id', value: string): Promise<Invoice | null> {
  const { data } = await (createAdminClient() as any).from('invoices').select('*').eq(column, value).maybeSingle();
  return data ? toInvoice(data) : null;
}

export async function markRefunded(id: string, refundedPence: number): Promise<void> {
  const { error } = await (createAdminClient() as any).from('invoices').update({ refunded_pence: refundedPence, refunded_at: new Date().toISOString() }).eq('id', id);
  if (error) throw new Error(error.message);
}
