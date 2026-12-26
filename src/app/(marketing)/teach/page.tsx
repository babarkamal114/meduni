import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { LinkButton } from '@/components/marketing/link-button';
import { PageIntro } from '@/components/marketing/page-intro';

const REASONS: Feature[] = [
  { icon: 'calendar', title: 'Flexible scheduling', text: 'Teach at times that suit your clinical work.' },
  { icon: 'ticket', title: 'Competitive pay', text: 'Ask us about rates when you get in touch.' },
  { icon: 'group', title: 'An international audience', text: 'Students join from the UK, the Middle East and beyond.' },
];

export const metadata: Metadata = genMetadata({
  title: 'Teach medical students online',
  description: 'Clinicians and faculty: teach medical students through live online webinars, at times that suit your clinical work.',
  type: 'website',
  url: '/teach',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <PageIntro
        title="Teach the topic you know best"
        lead="We work with clinicians and faculty who want to teach medical students through real cases."
        plate="heart"
      >
        <LinkButton href="/contact?about=teaching" label="Get in touch" />
      </PageIntro>
      <section className="mu-section">
        <h2>What we offer</h2>
        <FeatureList items={REASONS} />
      </section>
      <section className="mu-section mu-split">
        <h2>What to send us</h2>
        <ul className="mu-list">
          <li>A short summary of your clinical background</li>
          <li>Your GMC number</li>
          <li>Your teaching interests and experience</li>
          <li>The topics you would like to cover</li>
        </ul>
      </section>
    </>
  );
}
