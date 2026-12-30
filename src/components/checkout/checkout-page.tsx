import Link from 'next/link';
import { pagePath, priceLabel, signInTo, type ProductKind } from '@/lib/orders/paths';
import { CheckoutForm } from './checkout-form';
import { OrderSummary } from './order-summary';

interface CheckoutPageProps {
  kind: ProductKind;
  slug: string;
  title: string;
  pence: number;
  heading: string;
  lead: string;
  rows: [label: string, value: string][];
}

/** Where someone without an account buys a ticket or a course. */
export function CheckoutPage({ kind, slug, title, pence, heading, lead, rows }: CheckoutPageProps): React.ReactElement {
  const page = pagePath(kind, slug);
  return (
    <div className="mu-detail">
      <Link href={page} className="mu-back">
        Back to the {kind}
      </Link>
      <div className="mu-detail-grid mu-checkout">
        <div>
          <h1>{heading}</h1>
          <p className="mu-checkout-for">{title}</p>
          <p className="mu-lead">
            {lead} Already have an account? <Link href={signInTo(page)}>Sign in</Link>
          </p>
          <CheckoutForm kind={kind} slug={slug} pence={pence} />
        </div>
        <OrderSummary title={title} rows={rows} total={priceLabel(pence)} />
      </div>
    </div>
  );
}
