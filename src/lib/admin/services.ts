import { hasAi } from '@/lib/assistant/ai-answer';
import { hasR2 } from '@/lib/storage/r2';
import { hasMicrosoft } from '@/lib/email/microsoft';

export interface Service {
  name: string;
  ready: boolean;
  /** What does not work without it. */
  without: string;
}

/** Which outside services have keys set. Never returns the keys themselves. */
export function listServices(): Service[] {
  const has = (...keys: string[]): boolean => keys.every((key) => Boolean(process.env[key]?.trim()));
  return [
    { name: 'Stripe payments', ready: has('STRIPE_SECRET_KEY', 'NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY'), without: 'Nobody can buy a ticket.' },
    { name: 'Stripe webhook', ready: has('STRIPE_WEBHOOK_SECRET'), without: 'A buyer who closes the page early may not get their ticket or their email.' },
    { name: 'Cloudflare R2 files', ready: hasR2(), without: 'New pictures, videos and PDFs go to Supabase storage. See docs/files.md.' },
    { name: 'Zoom', ready: has('ZOOM_ACCOUNT_ID', 'ZOOM_CLIENT_ID', 'ZOOM_CLIENT_SECRET', 'ZOOM_HOST_USER_ID'), without: 'Meetings are not created for you. Paste joining links by hand.' },
    { name: 'Microsoft email', ready: hasMicrosoft(), without: 'Codes, tickets and invoices go through Resend, or not at all if that is missing too.' },
    { name: 'Resend email', ready: has('RESEND_API_KEY', 'RESEND_FROM'), without: 'News goes through your Microsoft mailbox, which is slow and not meant for large lists.' },
    { name: 'Reminder timer', ready: has('CRON_SECRET'), without: 'Ticket holders are not reminded about their session. See docs/emails.md.' },
    { name: 'Cloudflare Turnstile', ready: has('NEXT_PUBLIC_TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'), without: 'Sign-up has basic bot checks, but nothing to stop a determined one.' },
    { name: 'AI assistant (OpenAI)', ready: hasAi(), without: 'The assistant answers from our help pages only, and cannot explain clinical topics.' },
    { name: 'Site address', ready: has('NEXT_PUBLIC_APP_URL'), without: 'Links in emails can point to the wrong place.' },
  ];
}
