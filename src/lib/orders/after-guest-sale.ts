import { siteConfig } from '@/config/site';
import { isEmailBlocked } from '@/lib/auth/blocked-emails';
import { profileByEmail, profileById, type Profile } from '@/lib/data/profiles';
import { sentRecently } from '@/lib/email/send';
import { sendPurchase } from '@/lib/email/workflows';
import { getStripe, readGuestPayment } from '@/lib/stripe/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { MADE_FOR } from './buyer';
import { fulfilPayment } from './fulfil';
import { getInvoice } from './invoices';
import { movePurchase, owns, ownsNothing, purchaseFor, type Product } from './products';

type Result = { ok: true } | { ok: false; error: string };

const HELP = `Email ${siteConfig.contactEmail} and we will sort it out.`;
const NOT_YOURS: Result = { ok: false, error: `We cannot find that order on this device any more. ${HELP}` };
const CHANGES = 3;

/** Only for an account this very payment made, and only until its owner has proved the email is theirs. */
export async function mayCorrectEmail(buyer: Profile, paymentId: string): Promise<boolean> {
  if (buyer.isVerified) return false;
  const found = await createAdminClient()
    .auth.admin.getUserById(buyer.id)
    .catch(() => null);
  return found?.data.user?.app_metadata?.[MADE_FOR] === paymentId;
}

async function find(orderId: string) {
  const intent = await readGuestPayment(orderId);
  const sale = intent && (await fulfilPayment(intent));
  const buyer = sale?.ok ? await profileById(sale.userId) : null;
  return intent && sale?.ok && buyer ? { intent, sale, buyer } : null;
}

async function send(paymentId: string, userId: string, product: Product, again: string): Promise<Result> {
  const sent = await sendPurchase(product.kind, userId, product.id, { invoice: await getInvoice('payment_intent_id', paymentId), paymentIntentId: paymentId }, again);
  return sent.ok ? { ok: true } : { ok: false, error: `The email could not be sent. Your order is safe. Try again in a minute, or email ${siteConfig.contactEmail}.` };
}

export async function resendOrder(orderId: string): Promise<Result> {
  try {
    const order = await find(orderId);
    if (!order) return NOT_YOURS;
    if (await sentRecently(order.sale.product.kind === 'webinar' ? 'ticket' : 'course-bought', order.buyer.email, 60)) return { ok: false, error: 'We sent it less than a minute ago. Give it a moment to arrive.' };
    return await send(orderId, order.buyer.id, order.sale.product, String(Date.now()));
  } catch (error) {
    console.error('[orders] An order was not sent again:', error);
    return { ok: false, error: 'Something went wrong. Please try again.' };
  }
}

/** Puts right a mistyped email. The link sent to the old address stops working. */
export async function correctOrderEmail(orderId: string, typed: string): Promise<Result> {
  const email = typed.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Check this email address.' };
  try {
    const order = await find(orderId);
    if (!order) return NOT_YOURS;
    const { intent, buyer, sale } = order;
    if (email === buyer.email.toLowerCase()) return await resendOrder(orderId);
    const changes = Number(intent.metadata.email_changes ?? 0);
    if (changes >= CHANGES || (await isEmailBlocked(email)) || !(await mayCorrectEmail(buyer, orderId))) return { ok: false, error: `We cannot change this one here. ${HELP}` };

    const db = createAdminClient();
    const owner = await profileByEmail(email);
    let userId = buyer.id;
    if (owner) {
      // They have an account under the right address, so the order moves there.
      if (await owns(owner.id, sale.product)) return { ok: false, error: `That email already has this ${sale.product.kind === 'webinar' ? 'ticket' : 'course'}. ${HELP}` };
      const purchase = await purchaseFor(orderId);
      if (!purchase) return NOT_YOURS;
      await movePurchase(purchase, owner.id);
      userId = owner.id;
    } else {
      const { error } = await db.auth.admin.updateUserById(buyer.id, { email, email_confirm: true });
      if (error) throw new Error(error.message);
      const { error: unsaved } = await (db as any).from('profiles').update({ email }).eq('id', buyer.id);
      if (unsaved) throw new Error(unsaved.message);
    }
    const { error: invoiceError } = await (db as any).from('invoices').update({ user_id: userId, buyer_email: email }).eq('payment_intent_id', orderId);
    if (invoiceError) console.error('[orders] The invoice kept the old email:', invoiceError.message);
    // Only an empty account goes. They may have bought something else under the wrong address.
    if (owner && (await ownsNothing(buyer.id))) await db.auth.admin.deleteUser(buyer.id).catch((error: Error) => console.error('[orders] The spare account was not removed:', error.message));
    await getStripe()?.paymentIntents.update(orderId, { metadata: { buyer_email: email, email_changes: String(changes + 1) } });
    return await send(orderId, userId, sale.product, email);
  } catch (error) {
    console.error('[orders] An order email was not changed:', error);
    return { ok: false, error: `Something went wrong. ${HELP}` };
  }
}
