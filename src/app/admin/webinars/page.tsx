import type { Metadata } from 'next';
import { WebinarList } from '@/components/admin/webinar-list';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { listWebinars } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Webinars' };

export default async function AdminWebinarsPage({ searchParams }: { searchParams: Promise<{ show?: string }> }): Promise<React.ReactElement> {
  const [{ show }, webinars] = await Promise.all([searchParams, listWebinars()]);
  return (
    <div className="app-page">
      <PageHead title="Webinars">{webinars.length ? <LinkButton href="/admin/webinars/new" label="Add webinar" size="md" /> : null}</PageHead>
      {webinars.length ? (
        <WebinarList webinars={webinars} initialView={show === 'past' || show === 'draft' ? show : 'upcoming'} />
      ) : (
        <EmptyPanel icon="microphone" title="No webinars yet" text="Add the title, speaker and date. It stays a draft until you publish it." href="/admin/webinars/new" label="Add webinar" />
      )}
    </div>
  );
}
