import type Stripe from 'stripe';
import { profileByEmail } from '@/lib/data/profiles';
import { createAdminClient } from '@/lib/supabase/admin';
import { purchaseFor } from './products';

/** Kept on accounts made by a purchase, so that only that buyer can correct the email. */
export const MADE_FOR = 'made_for_payment';

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Makes an account for someone who has bought something, or been invited to it. They choose a password later. */
export async function makeAccount(email: string, name: string, wantsNews: boolean, paymentId?: string): Promise<string> {
  const db = createAdminClient();
  // Marked as confirmed so that nobody else can sign up with this address and be let straight in.
  // The site has its own record of whether the email is proven, and that stays empty until it is.
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: name }, ...(paymentId && { app_metadata: { [MADE_FOR]: paymentId } }) });
  if (error || !data.user) {
    // The checkout page and Stripe can both get here at once. Whoever lost the race finds the account.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      await pause(300);
      const found = await profileByEmail(email);
      if (found) return found.id;
    }
    throw new Error(error?.message ?? 'The account was not made.');
  }
  const { id } = data.user;
  const { error: noProfile } = await (db as any).from('profiles').upsert({ id, email, full_name: name });
  if (noProfile) throw new Error(noProfile.message);
  const { error: noNews } = await (db as any).from('email_preferences').upsert({ user_id: id, marketing_emails: wantsNews, updated_at: new Date().toISOString() });
  if (noNews) console.error('[orders] Could not save the news choice:', noNews.message);
  return id;
}

/** Who this payment is for. Makes the account if they do not have one yet. */
export async function findOrMakeBuyer(intent: Stripe.PaymentIntent): Promise<string | null> {
  const { user_id: userId, buyer_email: email, buyer_name: name, buyer_news: news } = intent.metadata ?? {};
  if (userId) return userId;
  if (!email) return null;
  // Already dealt with. Stripe may repeat an old message, from before the buyer corrected their email.
  const earlier = await purchaseFor(intent.id);
  if (earlier) return earlier.userId;
  return (await profileByEmail(email))?.id ?? makeAccount(email, name ?? '', news === 'yes', intent.id);
}
