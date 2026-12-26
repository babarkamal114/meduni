import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { accessFaqs } from '@/components/marketing/faq-items';
import { FaqList } from '@/components/marketing/faq-section';
import { LinkButton } from '@/components/marketing/link-button';
import { PricingSection } from '@/components/marketing/pricing-section';
import { getPricingConfig } from '@/lib/data/settings';

export const metadata: Metadata = genMetadata({
  title: 'Webinar prices for medical students',
  description: 'Pay only for the clinical webinars you want, with no subscription. Every ticket covers the live session, the replay and the notes.',
  type: 'website',
  url: '/pricing',
});

export default async function Page(): Promise<React.ReactElement> {
  const pricing = await getPricingConfig();
  return (
    <>
      <div className="mu-page-top">
        <PricingSection displayText={pricing.display_text} description={pricing.description} headingLevel="h1" />
      </div>
      <section className="mu-section mu-split">
        <div>
          <h2>Booking for a group?</h2>
          <p>University groups, societies and student cohorts can get a discounted rate.</p>
          <LinkButton href="/group-bookings" label="See group bookings" variant="secondary" />
        </div>
        <div>
          <h2>About your ticket</h2>
          <FaqList items={accessFaqs(pricing.description).slice(1)} />
        </div>
      </section>
    </>
  );
}
