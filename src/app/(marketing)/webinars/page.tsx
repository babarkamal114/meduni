import type { Metadata } from 'next';
import { getWebinars } from '@/lib/data/webinars';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { LinkButton } from '@/components/marketing/link-button';
import { PageIntro } from '@/components/marketing/page-intro';
import { isOpen } from '@/components/marketing/webinar-format';
import { WebinarRows } from '@/components/marketing/webinar-rows';

export const metadata: Metadata = genMetadata({
  title: 'Live webinars for medical students, with replays',
  description: 'See upcoming live clinical webinars for medical students, taught on Zoom by consultants and specialists. Every ticket includes the replay.',
  type: 'website',
  url: '/webinars',
});

export default async function WebinarsPage(): Promise<React.ReactElement> {
  const all = await getWebinars();
  const open = all.filter((webinar) => isOpen(webinar));
  const recorded = all.filter((webinar) => webinar.status === 'recorded');

  return (
    <>
      <PageIntro
        title="Live webinars for medical students"
        lead="Live clinical teaching with NHS consultants and specialists. Every ticket includes the replay."
      />
      <section className="mu-section is-first">
        <h2>Upcoming</h2>
        {open.length > 0 ? (
          <WebinarRows webinars={open} />
        ) : (
          <div className="mu-empty">
            <p>The next dates are being scheduled. Leave us a message and we will email you when booking opens.</p>
            <LinkButton href="/contact?about=dates" label="Ask about new dates" variant="secondary" />
          </div>
        )}
      </section>
      {recorded.length > 0 ? (
        <section className="mu-section">
          <h2>Watch any time</h2>
          <WebinarRows webinars={recorded} />
        </section>
      ) : null}
    </>
  );
}
