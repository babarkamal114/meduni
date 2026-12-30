import Stripe from 'stripe';
import { fulfilPayment, recordRefund } from '@/lib/orders/fulfil';
import { isSale } from '@/lib/orders/products';

const refuse = (error: string, status: number): Response => Response.json({ error }, { status });

/** Stripe calls this after a payment or a refund. Any answer other than 200 makes Stripe try again later. */
export async function POST(request: Request): Promise<Response> {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!key || !secret) return refuse('Webhook not configured', 500);
  const signature = request.headers.get('stripe-signature');
  if (!signature) return refuse('Missing stripe-signature', 400);

  let event: Stripe.Event;
  try {
    event = new Stripe(key).webhooks.constructEvent(await request.text(), signature, secret);
  } catch (error) {
    return refuse(error instanceof Error ? error.message : 'Invalid signature', 400);
  }

  try {
    if (event.type === 'payment_intent.succeeded' && isSale(event.data.object)) {
      const result = await fulfilPayment(event.data.object);
      if (!result.ok) {
        console.error('[stripe webhook] An order was not saved:', result.error);
        if (/not saved/.test(result.error)) return refuse(result.error, 500);
      }
    }
    if (event.type === 'charge.refunded') await recordRefund(event.data.object);
  } catch (error) {
    console.error('[stripe webhook]', error);
    return refuse('Failed, please retry', 500);
  }
  return Response.json({ received: true });
}
