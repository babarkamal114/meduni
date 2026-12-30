import Link from 'next/link';
import { LinkButton } from '@/components/marketing/link-button';
import { siteConfig } from '@/config/site';
import { getUser } from '@/lib/auth/getUser';
import { profileById } from '@/lib/data/profiles';
import { mayCorrectEmail } from '@/lib/orders/after-guest-sale';
import { fulfilPayment } from '@/lib/orders/fulfil';
import { checkoutPath, homePath, signInTo, type ProductKind } from '@/lib/orders/paths';
import { readGuestPayment } from '@/lib/stripe/server';
import { EmailHelp } from './email-help';

interface DoneViewProps {
  kind: ProductKind;
  slug: string;
  order: string;
}

function Message({ title, children }: { title: string; children: React.ReactNode }): React.ReactElement {
  return (
    <div className="mu-detail mu-done">
      <h1>{title}</h1>
      {children}
    </div>
  );
}

/** Where a buyer without an account lands after paying. */
export async function DoneView({ kind, slug, order }: DoneViewProps): Promise<React.ReactElement> {
  const thing = kind === 'webinar' ? 'ticket' : 'course';
  const intent = await readGuestPayment(order);

  if (!intent) {
    return (
      <Message title="Look in your email">
        <p className="mu-lead">We cannot show this order here any more. If you paid, the email in your inbox has everything you need. Nothing there? Email {siteConfig.contactEmail}.</p>
        <LinkButton href={`/${kind}s`} label={`See all ${kind}s`} variant="secondary" />
      </Message>
    );
  }
  if (intent.status === 'processing') {
    return (
      <Message title="Your payment is on its way">
        <p className="mu-lead">Your bank is still confirming it. We will email your {thing === 'ticket' ? 'ticket' : 'way in'} to {intent.metadata.buyer_email} as soon as it does, so you can close this page.</p>
      </Message>
    );
  }
  if (intent.status !== 'succeeded') {
    return (
      <Message title="The payment did not go through">
        <p className="mu-lead">You have not been charged. You can try again, with the same card or another one.</p>
        <LinkButton href={checkoutPath(kind, slug)} label="Try again" />
      </Message>
    );
  }

  const sale = await fulfilPayment(intent);
  const buyer = sale.ok ? await profileById(sale.userId) : null;
  if (!sale.ok || !buyer) {
    return (
      <Message title={!sale.ok && /refunded/.test(sale.error) ? `This ${thing} has been refunded` : 'We have your payment'}>
        <p className="mu-lead">
          {!sale.ok && /refunded/.test(sale.error) ? 'The money is on its way back to your card.' : `Your ${thing} is taking longer than usual. Please do not pay again. We will email it to ${intent.metadata.buyer_email}.`} Any questions? Email {siteConfig.contactEmail} and mention {intent.id}.
        </p>
      </Message>
    );
  }

  const { product } = sale;
  const [canChange, user] = await Promise.all([mayCorrectEmail(buyer, intent.id), getUser()]);
  const home = homePath(product.kind, product.slug);
  const isMine = user?.id === buyer.id;

  return (
    <Message title={product.kind === 'course' ? 'The course is yours' : product.isReplay ? 'The replay is yours' : 'You have a place'}>
      <p className="mu-lead">
        {product.title}. We have emailed your {product.kind === 'course' ? 'invoice and your way in' : 'ticket and invoice'} to <strong>{buyer.email}</strong>.
      </p>
      {buyer.isVerified ? (
        <>
          <p>This email already has a MedUni account, so your {thing} is waiting in it.</p>
          <LinkButton href={isMine ? home : signInTo(home)} label={isMine ? (product.kind === 'course' ? 'Open the course' : 'Open your session') : 'Sign in to see it'} />
        </>
      ) : (
        <>
          <h2>One thing left to do</h2>
          <ol className="mu-next-steps">
            <li>Open the email from us. It should arrive within a minute or two.</li>
            <li>Choose “Choose a password”. That confirms your email and opens your account.</li>
            <li>{product.kind === 'course' ? 'Start with the first lesson. Your place is saved as you go.' : product.isReplay ? 'Watch the replay as often as you like.' : 'Come back on the day. The join button opens 15 minutes before the start.'}</li>
          </ol>
        </>
      )}
      <EmailHelp order={intent.id} email={buyer.email} canChange={canChange} />
      <p>
        <Link href={`/${kind}s`}>See other {kind}s</Link>
      </p>
    </Message>
  );
}
