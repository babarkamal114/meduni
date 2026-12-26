import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getReplayUrl } from '@/app/dashboard/webinars/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { WebinarReplayPlayer } from '@/components/dashboard/webinar-replay-player';
import { getWebinarBySlug } from '@/lib/data/webinars';

export const metadata: Metadata = { title: 'Replay' };

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function DashboardWebinarReplayPage({ params }: PageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const [webinar, result] = await Promise.all([getWebinarBySlug(slug), getReplayUrl(slug)]);
  if (!webinar) notFound();
  return (
    <div className="app-page is-narrow">
      <Link href={`/dashboard/webinars/${slug}`} className="app-back">
        <AppIcon name="back" size={18} />
        Session details
      </Link>
      {'error' in result ? (
        <EmptyPanel icon="replay" title="This replay is not available" text={result.error} href={`/dashboard/webinars/${slug}`} label="Go to the session" />
      ) : (
        <article>
          <h1>{webinar.title}</h1>
          <p className="app-meta">{webinar.expert}</p>
          <WebinarReplayPlayer replayUrl={result.url} slug={slug} />
          {webinar.outcomes?.length ? (
            <>
              <h2>Covered in this session</h2>
              <ul className="mu-list">
                {webinar.outcomes.map((outcome) => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            </>
          ) : null}
        </article>
      )}
    </div>
  );
}
