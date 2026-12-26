import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { CaseSection } from '@/components/marketing/case-section';
import { ClosingSection } from '@/components/marketing/closing-section';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { LinkButton } from '@/components/marketing/link-button';
import { PageIntro } from '@/components/marketing/page-intro';

const COVERED: Feature[] = [
  { icon: 'stethoscope', title: 'A system for acute vertigo', text: 'A clear framework for assessing the patient quickly at the bedside.' },
  { icon: 'case', title: 'Peripheral or central', text: 'The red flags and patterns that change what you do next.' },
  { icon: 'notes', title: 'Evidence-based management', text: 'Investigations and treatment, laid out as a practical algorithm.' },
  { icon: 'station', title: 'Saying it in the OSCE', text: 'How to explain findings and a plan with structure.' },
];

const MANAGEMENT = [
  'Look for central red flags straight away.',
  'Carry out a focused neurological and vestibular assessment at the bedside.',
  'Escalate for urgent imaging if you suspect a stroke.',
  'Tailor treatment once a peripheral cause has been safely confirmed.',
];

export const metadata: Metadata = genMetadata({
  title: 'How we teach clinical medicine',
  description: 'See how a MedUni session takes one clinical topic from the anatomy, through a real patient case, to the OSCE station. Vertigo is the example.',
  type: 'website',
  url: '/how-we-teach',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <PageIntro
        title="One topic, from anatomy to exam station"
        lead="Every session follows the same path: understand the structure, reason through a patient, then practise saying it. Vertigo is our example here."
        plate="inner-ear"
      >
        <LinkButton href="/webinars" label="Browse webinars" />
      </PageIntro>
      <section className="mu-section">
        <h2>What the vertigo session covers</h2>
        <FeatureList items={COVERED} />
      </section>
      <CaseSection linkHref="/osce-practice" linkLabel="Practise it as an OSCE station" />
      <section className="mu-section mu-split">
        <h2>Then work out what to do</h2>
        <ol className="mu-list is-numbered">
          {MANAGEMENT.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <ClosingSection title="Practise the station" text="Eight minutes on the clock and a mark sheet to check yourself against." href="/osce-practice" label="Open OSCE practice" />
    </>
  );
}
