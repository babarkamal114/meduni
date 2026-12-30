import { Resend } from 'resend';
import type { Outgoing, SendResult } from './types';

const TEST_SENDER = 'onboarding@resend.dev';
/** Resend cannot send from addresses at these companies. */
const PERSONAL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|mail|protonmail)\./i;

export const hasResend = (): boolean => Boolean(process.env.RESEND_API_KEY?.trim());

function sender(): string {
  const from = process.env.RESEND_FROM?.trim();
  if (!from || PERSONAL.test(from)) return TEST_SENDER;
  return from.includes('<') ? from : `MedUni <${from}>`;
}

export async function sendWithResend(mail: Outgoing): Promise<SendResult> {
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY?.trim()).emails.send({
      from: sender(),
      to: mail.to,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      replyTo: mail.replyTo,
      attachments: mail.attachments?.map((file) => ({ filename: file.name, content: file.content, contentType: file.type })),
    });
    return error ? { ok: false, provider: 'resend', error: `Resend: ${error.message}` } : { ok: true, provider: 'resend' };
  } catch (error) {
    return { ok: false, provider: 'resend', error: error instanceof Error ? error.message : 'Resend could not be reached.' };
  }
}

/** Up to 100 news emails in one go. */
export async function sendNewsWithResend(mails: (Outgoing & { unsubscribeUrl: string })[]): Promise<SendResult> {
  try {
    const { error } = await new Resend(process.env.RESEND_API_KEY?.trim()).batch.send(
      mails.map((mail) => ({
        from: sender(),
        to: mail.to,
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        // Gives Gmail and Outlook their own unsubscribe button.
        headers: { 'List-Unsubscribe': `<${mail.unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }))
    );
    return error ? { ok: false, provider: 'resend', error: `Resend: ${error.message}` } : { ok: true, provider: 'resend' };
  } catch (error) {
    return { ok: false, provider: 'resend', error: error instanceof Error ? error.message : 'Resend could not be reached.' };
  }
}
