import type { Metadata } from 'next';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { LinkButton } from '@/components/marketing/link-button';
import { PageIntro } from '@/components/marketing/page-intro';

const STEPS: Feature[] = [
  { icon: 'group', title: 'Tell us about your group', text: 'How many of you there are, your year, and the topics you want to cover.' },
  { icon: 'ticket', title: 'We send you a price', text: 'A discounted rate for your group, by email.' },
  { icon: 'calendar', title: 'Agree a session', text: 'Join a scheduled webinar together, or ask us about a date for your group.' },
  { icon: 'replay', title: 'Learn, then revisit', text: 'Everyone gets their own access to the recording and notes.' },
];

export const metadata: Metadata = genMetadata({
  title: 'Group webinars for medical societies and universities',
  description: 'Discounted live clinical webinars for medical societies, university groups and student cohorts. Tell us your topic and group size for a price.',
  type: 'website',
  url: '/group-bookings',
});

export default function Page(): React.ReactElement {
  return (
    <>
      <PageIntro
        title="Bring your year group"
        lead="Discounted webinars for university groups, medical societies and organised student cohorts."
        plate="lungs"
      >
        <LinkButton href="/contact?about=groups" label="Ask for a group price" />
      </PageIntro>
      <section className="mu-section">
        <h2>How a group booking works</h2>
        <FeatureList items={STEPS} ordered />
      </section>
    </>
  );
}
