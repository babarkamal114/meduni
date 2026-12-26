import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { ClosingSection } from '@/components/marketing/closing-section';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { PageIntro } from '@/components/marketing/page-intro';

const PRINCIPLES: Feature[] = [
  { icon: 'stethoscope', title: 'Taught by clinicians', text: 'Our sessions are led by practising specialists and consultants who teach from their own work.' },
  { icon: 'case', title: 'Built on real cases', text: 'Every topic starts with a patient, because that is how you will meet it on the ward and in the exam.' },
  { icon: 'ticket', title: 'Priced for students', text: 'You pay for the sessions you want. There is no subscription.' },
  { icon: 'replay', title: 'Fits around placement', text: 'Join live when you can. Watch the replay when you cannot.' },
];

export const metadata: Metadata = genMetadata({
  title: 'About MedUni',
  description: 'MedUni runs small, affordable live webinars that help medical students turn what they have read into what they do for a patient.',
  type: 'website',
  url: '/about',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <PageIntro
        title="We teach the step between knowing and doing"
        lead="Medical students read about a condition long before they meet a patient who has it. MedUni runs live clinical webinars that close that gap."
        plate="heart"
      />
      <section className="mu-section mu-split">
        <h2>What we are here for</h2>
        <div className="mu-prose">
          <p>
            MedUni exists to make clinical teaching practical, affordable and easy to fit around a timetable. You sit down
            with a consultant, work through a case, and ask the question you might not ask on a busy ward round.
          </p>
          <p>
            Sessions are small, prices are low, and the recording is there to come back to. Better-prepared students
            become better doctors, and that is good for patients.
          </p>
        </div>
      </section>
      <section className="mu-section">
        <h2>How we work</h2>
        <FeatureList items={PRINCIPLES} />
      </section>
      <ClosingSection title="Join a session" text="See what is coming up and pick a topic you want to be surer of." />
    </>
  );
}
