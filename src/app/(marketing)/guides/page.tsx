import type { Metadata } from 'next';
import Link from 'next/link';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { PageIntro } from '@/components/marketing/page-intro';
import { GUIDES, isPublished } from '@/content/guides';
import { getUser } from '@/lib/auth/getUser';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = genMetadata({
  title: 'Study guides for medical students',
  description: 'Short, practical guides for medical students on OSCE technique and clinical skills. Free to read, with no account needed.',
  url: '/guides',
});

export default async function GuidesPage(): Promise<React.ReactElement> {
  const isAdmin = (await getUser())?.role === 'admin';
  return (
    <>
      <PageIntro title="Study guides" lead="Short, practical reads on the skills that clinical years and OSCEs ask for." plate="inner-ear" />
      <section className="mu-section is-first">
        <h2 className="mu-visually-hidden">All guides</h2>
        <ul className="mu-rows">
          {GUIDES.filter((guide) => isAdmin || isPublished(guide)).map((guide) => (
            <li key={guide.slug}>
              <p className="mu-row-date">{isPublished(guide) ? (guide.isClinical ? 'Clinical skills' : 'Exam technique') : 'Waiting for review'}</p>
              <div className="mu-row-main">
                <h3>
                  <Link href={`/guides/${guide.slug}`}>{guide.title}</Link>
                </h3>
                <p>{guide.lead}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <MoreToRead
        links={[
          { href: '/osce-practice', title: 'Practise an OSCE station' },
          { href: '/anatomy', title: '3D anatomy models' },
          { href: '/courses', title: 'Free courses and case studies' },
        ]}
      />
    </>
  );
}
