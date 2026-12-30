import { render } from '@react-email/render';
import { siteConfig } from '@/config/site';
import { EmailFrame } from './templates/kit';
import type { Email } from './templates/emails';

/** An email as HTML, and as plain text for readers and spam filters that want it. */
export async function renderEmail(email: Email): Promise<{ subject: string; html: string; text: string }> {
  const page = EmailFrame({ preview: email.preview, unsubscribeUrl: email.unsubscribeUrl, reason: email.reason, children: email.body });
  const [html, text] = await Promise.all([render(page), render(page, { plainText: true })]);
  // A line break in a subject could add headers of its own.
  return { subject: email.subject.replace(/\s+/g, ' ').trim().slice(0, 200) || siteConfig.name, html, text };
}
