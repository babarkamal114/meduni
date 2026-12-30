import { siteConfig } from '@/config/site';
import { createAdminClient } from '@/lib/supabase/admin';
import { hasMicrosoft, sendWithMicrosoft } from './microsoft';
import { renderEmail } from './render';
import { hasResend, sendWithResend } from './resend';
import type { Email } from './templates/emails';
import type { Attachment, Outgoing, SendResult } from './types';

export const canSendEmail = (): boolean => hasMicrosoft() || hasResend();

interface Delivery {
  to: string;
  kind: string;
  email: Email;
  userId?: string | null;
  /** The same key is only ever sent once, however often this runs. */
  key?: string;
  /** Do nothing if the log cannot be used. For emails on a timer, which would otherwise repeat. */
  needsLog?: boolean;
  replyTo?: string;
  attachments?: Attachment[];
  isSecret?: boolean;
}

const now = (): string => new Date().toISOString();
const STUCK = 10 * 60_000;

type Claim = { id: string | null } | 'repeat' | 'no-log';

/** Takes the right to send this email, so that two requests at once cannot both send it. */
async function claim({ to, kind, userId, key }: Delivery): Promise<Claim> {
  const db = createAdminClient() as any;
  const row = { dedupe_key: key ?? null, user_id: userId ?? null, kind, recipient: to, status: 'sending', updated_at: now() };
  const { data, error } = await db.from('email_log').insert(row).select('id').single();
  if (!error) return { id: data?.id ?? null };
  if (error.code !== '23505' || !key) return 'no-log';
  // Seen before. Carry on only if it failed, or was left half way.
  const { data: earlier } = await db.from('email_log').select('id, status, updated_at').eq('dedupe_key', key).maybeSingle();
  if (!earlier) return 'no-log';
  const isStuck = earlier.status === 'sending' && Date.now() - new Date(earlier.updated_at).getTime() > STUCK;
  if (earlier.status !== 'failed' && !isStuck) return 'repeat';
  const { data: taken } = await db.from('email_log').update({ status: 'sending', error: null, updated_at: now() }).eq('id', earlier.id).eq('updated_at', earlier.updated_at).select('id');
  return taken?.length ? { id: earlier.id } : 'repeat';
}

async function transport(mail: Outgoing): Promise<SendResult> {
  if (!hasMicrosoft() && !hasResend()) {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[email] Not sent, because no email service is set up. To: ${mail.to}. Subject: ${mail.subject}`);
      return { ok: true };
    }
    return { ok: false, error: 'No email service is set up.' };
  }
  if (!hasMicrosoft()) return sendWithResend(mail);
  const first = await sendWithMicrosoft(mail);
  if (first.ok || first.mayHaveSent || !hasResend()) return first;
  console.error('[email] Microsoft failed, trying Resend:', first.error);
  const second = await sendWithResend(mail);
  return second.ok ? { ...second, error: `Sent with Resend, because Microsoft failed. ${first.error}` } : { ...first, error: `${first.error} ${second.error}` };
}

/** Sends one email. Never throws: an email must not undo the thing it is about. */
export async function deliver(delivery: Delivery): Promise<SendResult> {
  const { to, kind, email, replyTo, attachments, isSecret } = delivery;
  try {
    const claimed = await claim(delivery);
    if (claimed === 'repeat') return { ok: true, isRepeat: true };
    if (claimed === 'no-log' && delivery.needsLog) return { ok: false, error: 'The email log is missing. Run the emails migration in Supabase.' };
    const result = await transport({ to, ...(await renderEmail(email)), replyTo: replyTo ?? siteConfig.contactEmail, attachments, isSecret });
    if (!result.ok) console.error(`[email] ${kind} was not sent:`, result.error);
    if (claimed !== 'no-log' && claimed.id) {
      await (createAdminClient() as any)
        .from('email_log')
        .update({ status: result.ok ? 'sent' : 'failed', provider: result.provider ?? null, error: result.error?.slice(0, 500) ?? null, updated_at: now() })
        .eq('id', claimed.id);
    }
    return result;
  } catch (error) {
    console.error(`[email] ${kind} was not sent:`, error);
    return { ok: false, error: error instanceof Error ? error.message : 'The email could not be made.' };
  }
}

/** Sends several, four at a time, which is as many as one Microsoft mailbox allows. */
export async function deliverAll(deliveries: Delivery[]): Promise<{ sent: number; failed: number }> {
  const tally = { sent: 0, failed: 0 };
  for (let at = 0; at < deliveries.length; at += 4) {
    const results = await Promise.all(deliveries.slice(at, at + 4).map(deliver));
    results.forEach((result) => {
      if (!result.ok) tally.failed += 1;
      else if (!result.isRepeat) tally.sent += 1;
    });
  }
  return tally;
}

/** True when this kind of email went to this address within the last `seconds`. */
export async function sentRecently(kind: string, to: string, seconds: number): Promise<boolean> {
  const { data } = await (createAdminClient() as any)
    .from('email_log')
    .select('id')
    .eq('kind', kind)
    .eq('recipient', to)
    .gte('created_at', new Date(Date.now() - seconds * 1000).toISOString())
    .limit(1);
  return Boolean(data?.length);
}
