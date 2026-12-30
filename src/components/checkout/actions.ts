'use server';

import { z } from 'zod';
import { isEmailBlocked } from '@/lib/auth/blocked-emails';
import { getUser } from '@/lib/auth/getUser';
import { passesHumanCheck } from '@/lib/auth/human-check';
import { profileByEmail } from '@/lib/data/profiles';
import { reuseGuestPayment, startGuestPayment, type StartedPayment } from '@/lib/stripe/server';
import { formatZodFieldErrors, personNameSchema } from '@/lib/validations/auth';
import { correctOrderEmail, resendOrder } from '@/lib/orders/after-guest-sale';
import type { ProductKind } from '@/lib/orders/paths';
import { loadProduct, owns } from '@/lib/orders/products';
import { tooMany, visitorAddress } from '@/lib/security/rate-limit';

const detailsSchema = z.object({ name: personNameSchema, email: z.string().trim().toLowerCase().min(1, 'Enter your email').email('Check this email address') });

export interface OrderDetails {
  kind: ProductKind;
  slug: string;
  name: string;
  email: string;
  wantsNews: boolean;
  /** What the page said it would cost. */
  pence: number;
  website: string;
  seconds: number;
  human: string;
}

export type StartResult = StartedPayment | { error: string; fields?: Record<string, string[]>; isOwned?: boolean };

/** Checks the buyer's details and prepares the payment. Nothing is charged, and no account is made, until they have paid. */
export async function startOrder(details: OrderDetails): Promise<StartResult> {
  const parsed = detailsSchema.safeParse(details);
  if (!parsed.success) return { error: '', fields: formatZodFieldErrors(parsed.error) };
  const { name, email } = parsed.data;
  const wait = await tooMany([['order', await visitorAddress()]]);
  if (wait) return { error: `${wait} You have not been charged.` };
  if (await getUser()) return { error: 'You are signed in now, so reload this page to carry on. You have not been charged.' };

  try {
    const kind = details.kind === 'course' ? 'course' : 'webinar';
    const product = await loadProduct(kind, details.slug);
    const pence = product?.pence;
    if (!product?.isOnSale || !pence) return { error: `This ${kind} is no longer on sale. You have not been charged.` };
    if (pence !== details.pence) return { error: 'The price has just changed. Reload the page to see it. You have not been charged.' };
    if (await isEmailBlocked(email)) return { error: 'We cannot take an order from this email. If that seems wrong, contact us.' };
    const owner = await profileByEmail(email);
    if (owner && (await owns(owner.id, product))) return { error: `${kind === 'webinar' ? 'There is already a ticket for this webinar' : 'This course has already been bought'} under that email, so you do not need to pay again.`, isOwned: true };

    const order = { product, amountPence: pence, buyer: { email, name, wantsNews: details.wantsNews } };
    const started = await reuseGuestPayment(order);
    if (started) return started;
    // Bots fill in the hidden box, or send the form faster than anyone can type.
    if (details.website || !(details.seconds >= 3)) return { error: 'That was too quick for us to check. Wait a few seconds and try again.' };
    if (!(await passesHumanCheck(details.human))) return { error: 'We could not confirm you are a person. Complete the check and try again.' };
    return (await startGuestPayment(order)) ?? { error: 'Card payments are not available right now. You have not been charged. Please try again later.' };
  } catch (error) {
    console.error('[orders] An order could not be started:', error);
    return { error: 'Something went wrong on our side. You have not been charged. Please try again.' };
  }
}

export type NoteResult = { ok: true } | { ok: false; error: string };

export async function sendOrderAgain(order: string): Promise<NoteResult> {
  const wait = await tooMany([['orderEmail', await visitorAddress()]]);
  return wait ? { ok: false, error: wait } : resendOrder(order);
}

export async function changeOrderEmail(order: string, email: string): Promise<NoteResult> {
  const wait = await tooMany([['orderEmail', await visitorAddress()]]);
  return wait ? { ok: false, error: wait } : correctOrderEmail(order, email);
}
