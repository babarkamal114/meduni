import type { Metadata } from 'next';
import { PageHead } from '@/components/dashboard/page-head';
import { WebinarsContent } from '@/components/dashboard/webinars-content';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Webinars' };

export default async function DashboardWebinarsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { webinars } = await getLearnerSnapshot(user.id);
  return (
    <div className="app-page">
      <PageHead title="Webinars" text="Every ticket includes the live session, the replay and the notes." />
      <WebinarsContent webinars={webinars} />
    </div>
  );
}
