import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { accessFaqs, generalFaqs } from '@/components/marketing/faq-items';
import { FaqList } from '@/components/marketing/faq-section';
import { ClosingSection } from '@/components/marketing/closing-section';
import { getPricingConfig } from '@/lib/data/settings';

export const metadata: Metadata = genMetadata({
  title: 'Questions about webinars, replays and certificates',
  description: 'What MedUni webinars cost, how replays and CPD certificates work, whether you can join from outside the UK, and how to book for a group.',
  type: 'website',
  url: '/faq',
});

export default async function Page(): Promise<React.ReactElement> {
  const pricing = await getPricingConfig();
  return (
    <>
      <header className="mu-intro is-tight">
        <div>
          <h1>Questions and answers</h1>
          <p>Prices, replays, certificates and how the sessions run.</p>
        </div>
      </header>
      <section className="mu-section mu-split is-first">
        <h2>Tickets and access</h2>
        <FaqList items={accessFaqs(pricing.description)} />
      </section>
      <section className="mu-section mu-split">
        <h2>Joining and teaching</h2>
        <FaqList items={generalFaqs} />
      </section>
      <ClosingSection title="Still stuck?" text="Send us a message and we will reply by email." href="/contact" label="Contact us" />
    </>
  );
}
