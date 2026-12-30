import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CheckoutPage } from '@/components/checkout/checkout-page';
import { canBuy, formatLength, isKnown, priceInPence } from '@/components/marketing/webinar-format';
import { getUser } from '@/lib/auth/getUser';
import { getWebinarBySlug } from '@/lib/data/webinars';

export const metadata: Metadata = { title: 'Get your ticket', robots: { index: false } };

/** Buying without an account. Members use the button on the webinar page. */
export default async function TicketPage({ params }: { params: Promise<{ slug: string }> }): Promise<React.ReactElement> {
  const { slug } = await params;
  const [webinar, user] = await Promise.all([getWebinarBySlug(slug), getUser()]);
  if (!webinar) notFound();
  const pence = priceInPence(webinar.price);
  if (user || !pence || !canBuy(webinar)) redirect(`/webinars/${slug}`);
  const isReplay = webinar.status === 'recorded';
  const date = webinar.scheduledAt
    ? `${new Date(webinar.scheduledAt).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} UK time`
    : 'To be confirmed. We will email you.';
  const rows: [string, string | false][] = [
    ['With', webinar.expert],
    isReplay ? ['Format', 'Replay, ready to watch now'] : ['Date', date],
    ['Length', isKnown(webinar.duration) && formatLength(webinar.duration)],
    ['Included', !isReplay && 'The live session on Zoom, and the replay'],
  ];
  return (
    <CheckoutPage
      kind="webinar"
      slug={slug}
      title={webinar.title}
      pence={pence}
      heading={isReplay ? 'Buy the replay' : 'Get your ticket'}
      lead="No account needed. Pay here, and we will email your ticket and set up the rest."
      rows={rows.filter((row): row is [string, string] => Boolean(row[1]))}
    />
  );
}
