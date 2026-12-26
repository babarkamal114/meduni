import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { JsonLd } from '@/components/seo/json-ld';
import { GUIDES, isPublished, type Guide } from '@/content/guides';
import { getUser } from '@/lib/auth/getUser';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { article, breadcrumbs } from '@/lib/seo/schema';

interface GuidePageProps {
  params: Promise<{ slug: string }>;
}

/** Guides that are waiting for a clinician can only be opened by an admin. */
async function load(params: GuidePageProps['params']): Promise<Guide | undefined> {
  const { slug } = await params;
  const guide = GUIDES.find((item) => item.slug === slug);
  return guide && (isPublished(guide) || (await getUser())?.role === 'admin') ? guide : undefined;
}

export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const guide = await load(params);
  if (!guide) return { title: 'Guide not found', robots: { index: false } };
  return {
    ...genMetadata({ title: guide.title, description: guide.description, type: 'article', url: `/guides/${guide.slug}`, hasOwnImage: true }),
    robots: isPublished(guide) ? undefined : { index: false },
  };
}

const day = (value: string): string => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default async function GuidePage({ params }: GuidePageProps): Promise<React.ReactElement> {
  const guide = await load(params);
  if (!guide) notFound();
  const { slug, title, lead, updated, reviewer, sections, sources, next } = guide;
  return (
    <>
      <JsonLd data={[article({ ...guide, path: `/guides/${slug}` }), breadcrumbs([['Guides', '/guides'], [title, `/guides/${slug}`]])]} />
      <article className="legal guide">
        <Link href="/guides" className="mu-back">
          All guides
        </Link>
        <header>
          <h1>{title}</h1>
          <p className="mu-lead">{lead}</p>
          <p>
            {reviewer ? `Checked by ${reviewer.name}, ${reviewer.role}, ${day(reviewer.date)}. ` : ''}Updated {day(updated)}
          </p>
          {isPublished(guide) ? null : (
            <p className="guide-waiting" role="status">
              Only admins can see this. A clinician needs to check it first. Then add their name to src/content/guides.tsx to publish it.
            </p>
          )}
        </header>
        <div className="legal-body">
          <nav aria-label="On this page">
            <ol>
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>
          <div>
            {sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.body}
              </section>
            ))}
            {sources.length ? (
              <section>
                <h2>Sources</h2>
                <ul>
                  {sources.map((source) => (
                    <li key={source.href}>
                      <a href={source.href}>{source.title}</a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
            <p className="mu-note">This guide is for study. It is not medical advice, and it does not replace local or national guidance.</p>
          </div>
        </div>
      </article>
      <MoreToRead links={next} />
    </>
  );
}
