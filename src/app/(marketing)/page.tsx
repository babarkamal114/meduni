import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/seo/json-ld';
import { siteConfig } from '@/config/site';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { organisation, website } from '@/lib/seo/schema';
import { getUser } from '@/lib/auth/getUser';
import { getCatalogue } from '@/lib/data/catalogue';
import { getWebinars } from '@/lib/data/webinars';
import { getPricingConfig } from '@/lib/data/settings';
import { CaseSection } from '@/components/marketing/case-section';
import { accessFaqs } from '@/components/marketing/faq-items';
import { FaqList } from '@/components/marketing/faq-section';
import { type Feature, FeatureList } from '@/components/marketing/feature-list';
import { HeroSection } from '@/components/marketing/hero-section';
import { CaseRows, CourseRows } from '@/components/marketing/learning-rows';
import { LinkButton } from '@/components/marketing/link-button';
import { PricingSection } from '@/components/marketing/pricing-section';
import { isOpen } from '@/components/marketing/webinar-format';
import { WebinarRows } from '@/components/marketing/webinar-rows';

export const metadata: Metadata = {
  ...genMetadata({ title: 'Live clinical webinars for medical students', description: siteConfig.description, url: '/' }),
};

const INCLUDED: Feature[] = [
  { icon: 'microphone', title: 'Live, in small groups', text: 'Few enough people that you can ask a question and get an answer.' },
  { icon: 'case', title: 'Real patient cases', text: 'You reason through a presentation, not a list of facts about it.' },
  { icon: 'station', title: 'OSCE technique', text: 'How to structure a station, and what the mark sheet rewards.' },
  { icon: 'replay', title: 'The replay', text: 'Watch it again the week before your exam, from your dashboard.' },
  { icon: 'notes', title: 'Notes for every session', text: 'Written materials to download and annotate.' },
  { icon: 'certificate', title: 'A certificate', text: 'Proof of attendance for your portfolio, with CPD where eligible.' },
];

const PLATES = [
  { src: 'heart', name: 'Heart', text: 'Chambers, great vessels and coronary arteries' },
  { src: 'inner-ear', name: 'Inner ear', text: 'The canals, the vestibule and the cochlea' },
  { src: 'lungs', name: 'Lungs', text: 'Lobes, fissures and the bronchial tree' },
];

export default async function HomePage(): Promise<React.ReactElement> {
  const [webinars, pricing, { courses, cases }, user] = await Promise.all([getWebinars(), getPricingConfig(), getCatalogue(), getUser()]);
  const open = webinars.filter((webinar) => isOpen(webinar)).slice(0, 4);
  const recorded = webinars.filter((webinar) => webinar.status === 'recorded').slice(0, 3);

  return (
    <>
      <JsonLd data={[organisation(), website()]} />
      <HeroSection />

      <section className="mu-section mu-split" id="webinars">
        <div>
          <h2>{open.length > 0 || recorded.length === 0 ? 'Upcoming webinars' : 'Watch a session now'}</h2>
          <LinkButton href="/webinars" label="See all webinars" variant="secondary" size="md" />
        </div>
        {open.length > 0 || recorded.length > 0 ? (
          <WebinarRows webinars={open.length > 0 ? open : recorded} />
        ) : (
          <div className="mu-empty">
            <p>The next dates are being scheduled. Leave us a message and we will email you when booking opens.</p>
            <LinkButton href="/contact?about=dates" label="Ask about new dates" variant="secondary" />
          </div>
        )}
      </section>

      {courses.length ? (
        <section className="mu-section mu-split" id="courses">
          <div>
            <h2>Courses to take at your own pace</h2>
            <p>Lessons, quizzes and a certificate for each module. Free with an account.</p>
            <LinkButton href="/courses" label="See all courses" variant="secondary" size="md" />
          </div>
          <CourseRows courses={courses.slice(0, 3)} />
        </section>
      ) : null}

      <CaseSection />

      {cases.length ? (
        <section className="mu-section mu-split" id="case-studies">
          <div>
            <h2>More cases to work through</h2>
            <p>Decide what to do next for each patient, and see where it leads.</p>
            <LinkButton href="/courses#case-studies" label="See all case studies" variant="secondary" size="md" />
          </div>
          <CaseRows cases={cases.slice(0, 3)} isSignedIn={Boolean(user)} />
        </section>
      ) : null}

      <section className="mu-section" id="features">
        <h2>What you get with a ticket</h2>
        <FeatureList items={INCLUDED} />
      </section>

      <section className="mu-section mu-plates">
        <div>
          <h2>Know the structure first</h2>
          <p>Slice, turn and label three anatomical models. They are free to use, with no account needed.</p>
          <LinkButton href="/anatomy" label="Open the models" variant="secondary" />
        </div>
        <ul>
          {PLATES.map((plate) => (
            <li key={plate.src}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/plates/${plate.src}.svg`} alt="" loading="lazy" />
              <h3>{plate.name}</h3>
              <p>{plate.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <PricingSection displayText={pricing.display_text} description={pricing.description} />

      <section className="mu-section mu-split" id="faq">
        <div>
          <h2>Before you book</h2>
          <LinkButton href="/faq" label="Read all questions" variant="secondary" size="md" />
        </div>
        <FaqList items={accessFaqs(pricing.description)} />
      </section>

      <section className="mu-section mu-doors">
        <Link href="/group-bookings">
          <h2>Bring your year group</h2>
          <p>Discounted rates for university groups, societies and student cohorts.</p>
        </Link>
        <Link href="/teach">
          <h2>Teach with us</h2>
          <p>For clinicians and faculty who want to teach through real cases.</p>
        </Link>
      </section>
    </>
  );
}
