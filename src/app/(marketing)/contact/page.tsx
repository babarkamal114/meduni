import type { Metadata } from 'next';
import Link from 'next/link';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { siteConfig } from '@/config/site';
import { ContactForm } from '@/components/marketing/contact-section';
import { SUBJECT_BY_TOPIC } from '@/components/marketing/contact-subjects';

export const metadata: Metadata = genMetadata({
  title: 'Contact MedUni',
  description: 'Ask about a webinar booking, get help with your account, arrange a group session, or tell us you would like to teach.',
  type: 'website',
  url: '/contact',
});

interface PageProps {
  searchParams: Promise<{ about?: string }>;
}

export default async function ContactPage({ searchParams }: PageProps): Promise<React.ReactElement> {
  const { about } = await searchParams;
  return (
    <section className="mu-contact">
      <div>
        <h1>Talk to us</h1>
        <p className="mu-lead">Ask about a booking, get help with your account, or tell us you would like to teach.</p>
        <dl>
          <dt>Email</dt>
          <dd>
            <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
          </dd>
          <dt>WhatsApp</dt>
          <dd>Available on request. Email us first and we will share the number.</dd>
          <dt>Looking for a quick answer?</dt>
          <dd>
            <Link href="/faq">Read the FAQ</Link>
          </dd>
        </dl>
      </div>
      <ContactForm initialSubject={(about && SUBJECT_BY_TOPIC[about]) || undefined} />
    </section>
  );
}
