import { after } from 'next/server';
import type Stripe from 'stripe';
import { sendPurchase, sendRefund } from '@/lib/email/workflows';
import { createAdminClient } from '@/lib/supabase/admin';
import { findOrMakeBuyer } from './buyer';
import { createInvoice, getInvoice, markRefunded } from './invoices';
import { give, isSale, productOf, purchaseFor, removePurchase, titleOf, type Product } from './products';

export type Fulfilment = { ok: true; product: Product; userId: string } | { ok: false; error: string };

/**
 * Turns a finished payment into a ticket or a course, an invoice and one email. The checkout page
 * and Stripe's webhook both call this, in either order and as often as they like.
 */
export async function fulfilPayment(intent: Stripe.PaymentIntent): Promise<Fulfilment> {
  if (intent.status !== 'succeeded') return { ok: false, error: 'Payment not completed.' };
  if (!isSale(intent)) return { ok: false, error: 'This payment is not for a webinar or a course.' };
  const product = await productOf(intent);
  if (!product) return { ok: false, error: 'What this payment was for has been deleted.' };

  const earlier = await getInvoice('payment_intent_id', intent.id);
  // A late repeat from Stripe must not hand back something that has been refunded.
  if (earlier && earlier.refundedPence >= earlier.amountPence) return { ok: false, error: 'This payment has been refunded.' };

  const unsaved: Fulfilment = { ok: false, error: `Your payment went through, but the ${product.kind === 'webinar' ? 'ticket' : 'course'} was not saved. We are on it, so please do not pay again.` };
  let userId: string | null;
  try {
    userId = await findOrMakeBuyer(intent);
  } catch (error) {
    console.error('[orders] No account for a payment:', intent.id, error);
    return unsaved;
  }
  if (!userId) return { ok: false, error: 'This payment does not say who it is for.' };
  const { error } = await give(userId, product, intent.id);
  if (error) {
    console.error('[orders] A payment could not be handed over:', intent.id, error);
    return unsaved;
  }

  const { data: buyer } = await (createAdminClient() as any).from('profiles').select('email, full_name').eq('id', userId).maybeSingle();
  if (buyer?.email) {
    const invoice = await createInvoice({
      userId,
      product,
      paymentIntentId: intent.id,
      description: product.title,
      detail: product.detail,
      buyerName: intent.metadata.buyer_name || buyer.full_name?.trim() || buyer.email,
      buyerEmail: buyer.email,
      amountPence: intent.amount_received || intent.amount,
    });
    after(() => sendPurchase(product.kind, userId, product.id, { invoice, paymentIntentId: intent.id }));
  }
  return { ok: true, product, userId };
}

/** Records a refund made in Stripe, takes back what was bought if it was for the full amount, and tells the buyer. */
export async function recordRefund(charge: Stripe.Charge): Promise<void> {
  const intentId = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
  if (!intentId || !charge.amount_refunded) return;
  const [invoice, purchase] = await Promise.all([getInvoice('payment_intent_id', intentId), purchaseFor(intentId)]);
  const userId = invoice?.userId ?? purchase?.userId;
  if (!userId && !invoice) return;
  const already = invoice?.refundedPence ?? 0;
  const isFull = charge.amount_refunded >= charge.amount;
  const description = invoice?.description ?? (purchase && (await titleOf(purchase)));
  if (invoice && charge.amount_refunded > already) await markRefunded(invoice.id, charge.amount_refunded);
  if (isFull && purchase) await removePurchase(purchase);
  await sendRefund({
    userId: userId ?? null,
    fallbackEmail: invoice?.buyerEmail,
    key: `refund:${charge.id}:${charge.amount_refunded}`,
    kind: purchase?.kind ?? invoice?.kind ?? 'webinar',
    description: description ?? 'Your order',
    // A second part refund arrives as a running total, so say only what is new.
    amountPence: charge.amount_refunded > already ? charge.amount_refunded - already : charge.amount_refunded,
    isFull,
    invoiceNumber: invoice?.number ?? null,
  });
}
