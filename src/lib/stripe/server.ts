import Stripe from 'stripe';
import { getUser } from '@/lib/auth/getUser';
import { fulfilPayment } from '@/lib/orders/fulfil';
import { readOrders, rememberOrder } from '@/lib/orders/order-cookie';
import type { ProductKind } from '@/lib/orders/paths';
import { loadProduct, metadataFor, owns, type Product } from '@/lib/orders/products';

function isValidStripeSecretKey(key: string): boolean {
  return key.startsWith('sk_test_') || key.startsWith('sk_live_');
}

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key || !isValidStripeSecretKey(key)) return null;
  return new Stripe(key);
}

export type CreatePaymentIntentResult =
  | { clientSecret: string }
  | { error: string };

/** Starts a payment for someone who is signed in. */
export async function createMemberPayment(kind: ProductKind, slug: string): Promise<CreatePaymentIntentResult> {
  const stripe = getStripe();
  if (!stripe) return { error: 'Payment is not configured. Add your Stripe keys to enable purchases.' };
  const [product, user] = await Promise.all([loadProduct(kind, slug), getUser()]);
  if (!product?.pence || !product.isOnSale) return { error: `This ${kind} is not on sale.` };
  if (!user) return { error: 'Sign in first.' };
  if (await owns(user.id, product)) return { error: `You already have this ${kind}. Reload the page to open it.` };
  const amountPence = product.pence;
  const metadata = { ...metadataFor(product), user_id: user.id };

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountPence,
      currency: 'gbp',
      metadata,
      automatic_payment_methods: { enabled: true },
    });
    if (!paymentIntent.client_secret) {
      return { error: 'Failed to create payment session.' };
    }
    return { clientSecret: paymentIntent.client_secret };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Payment setup failed';
    return { error: message };
  }
}

export type GrantAccessResult =
  | { success: true; slug: string }
  | { success: false; error: string };

export async function grantAccessAfterPaymentFromIntent(paymentIntentId: string): Promise<GrantAccessResult> {
  const stripe = getStripe();
  if (!stripe) {
    return { success: false, error: 'Payment is not configured.' };
  }

  let paymentIntent: Stripe.PaymentIntent;
  try {
    paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch {
    return { success: false, error: 'Invalid payment reference.' };
  }

  const result = await fulfilPayment(paymentIntent);
  return result.ok ? { success: true, slug: result.product.slug } : { success: false, error: result.error };
}

export interface GuestOrder {
  product: Product;
  amountPence: number;
  buyer: { email: string; name: string; wantsNews: boolean };
}

const guestMetadata = ({ product, buyer }: GuestOrder): Record<string, string> => ({
  ...metadataFor(product),
  buyer_email: buyer.email,
  buyer_name: buyer.name,
  buyer_news: buyer.wantsNews ? 'yes' : 'no',
});

export type StartedPayment = { id: string; clientSecret: string };

/** Picks up a payment this browser has already started for the same thing, such as after a declined card. */
export async function reuseGuestPayment(order: GuestOrder): Promise<StartedPayment | null> {
  const stripe = getStripe();
  const [latest] = await readOrders();
  if (!stripe || !latest) return null;
  try {
    const intent = await stripe.paymentIntents.retrieve(latest);
    if (intent.metadata[`${order.product.kind}_id`] !== order.product.id || intent.metadata.user_id || intent.status !== 'requires_payment_method' || !intent.client_secret) return null;
    await stripe.paymentIntents.update(intent.id, { amount: order.amountPence, metadata: guestMetadata(order) });
    return { id: intent.id, clientSecret: intent.client_secret };
  } catch {
    return null;
  }
}

export async function startGuestPayment(order: GuestOrder): Promise<StartedPayment | null> {
  const stripe = getStripe();
  if (!stripe) return null;
  try {
    const intent = await stripe.paymentIntents.create({ amount: order.amountPence, currency: 'gbp', metadata: guestMetadata(order), automatic_payment_methods: { enabled: true } });
    if (!intent.client_secret) return null;
    await rememberOrder(intent.id);
    return { id: intent.id, clientSecret: intent.client_secret };
  } catch (error) {
    console.error('[orders] A guest payment could not start:', error);
    return null;
  }
}

/** A payment started without an account in this browser. Null for anybody else's. */
export async function readGuestPayment(id: string): Promise<Stripe.PaymentIntent | null> {
  const stripe = getStripe();
  if (!stripe || !(await readOrders()).includes(id)) return null;
  const intent = await stripe.paymentIntents.retrieve(id).catch(() => null);
  return intent?.metadata.buyer_email ? intent : null;
}

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  return Boolean(key && isValidStripeSecretKey(key));
}
