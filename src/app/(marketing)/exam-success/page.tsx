import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { ClosingSection } from '@/components/marketing/closing-section';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { LinkButton } from '@/components/marketing/link-button';
import { PageIntro } from '@/components/marketing/page-intro';

const PROBLEMS = [
  { problem: 'Superficial understanding', cause: 'You can list the causes, but not say which one fits this patient.', fix: 'Learn actively. Commit to an answer before you see the reasoning.' },
  { problem: 'Too little clinical exposure', cause: 'You have read about the sign, but never had to look for it.', fix: 'Work through real cases with someone who sees them every week.' },
  { problem: 'Weak exam technique', cause: 'You run out of time, or the examiner never hears what you know.', fix: 'Learn the format. Practise against the clock and a mark sheet.' },
  { problem: 'Nerves', cause: 'One bad station unsettles the next.', fix: 'Practise often enough that a structure comes to you under pressure.' },
];

const SUPPORT: Feature[] = [
  { icon: 'microphone', title: 'Consultant-led discussion', text: 'Hear how a clinician reasons through the case, and ask why.' },
  { icon: 'notes', title: 'Mark sheets explained', text: 'See what examiners are listening for, point by point.' },
  { icon: 'station', title: 'Deliberate practice', text: 'Repeat the hard part until it stops being the hard part.' },
];

export const metadata: Metadata = genMetadata({
  title: 'How to prepare for OSCEs and clinical exams',
  description: 'Where medical students lose marks in OSCEs and clinical exams, why it happens, and what to do about it before exam day.',
  type: 'website',
  url: '/exam-success',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <PageIntro
        title="Knowing it is not the same as showing it"
        lead="Exam performance is a skill of its own. Here is where students tend to lose marks, and what helps."
      >
        <LinkButton href="/osce-practice" label="Practise a station" />
      </PageIntro>
      <section className="mu-section">
        <h2>Where the marks go</h2>
        <ul className="mu-compare">
          {PROBLEMS.map((row) => (
            <li key={row.problem}>
              <h3>{row.problem}</h3>
              <p>{row.cause}</p>
              <p>{row.fix}</p>
            </li>
          ))}
        </ul>
      </section>
      <section className="mu-section">
        <h2>How our sessions help</h2>
        <FeatureList items={SUPPORT} />
      </section>
      <MoreToRead links={[{ href: '/guides/osce-station-timing', title: 'How to use eight minutes in an OSCE station' }, { href: '/osce-practice', title: 'Practise a timed vertigo station' }, { href: '/webinars', title: 'Join a live session' }]} />
      <ClosingSection title="Start with one topic" text="Pick the one you hope does not come up." />
    </>
  );
}
