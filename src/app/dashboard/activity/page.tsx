import type { Metadata } from 'next';
import { ActivityGrid } from '@/components/dashboard/activity-grid';
import { ActivityList } from '@/components/dashboard/activity-feed';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { ACTIVITY_PAGE_SIZE, getRecentActivity, type RecentActivityItem } from '@/lib/data/dashboard';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Activity' };

interface ActivityPageProps {
  searchParams: Promise<{ page?: string }>;
}

function byDay(items: RecentActivityItem[]): [string, RecentActivityItem[]][] {
  const days = new Map<string, RecentActivityItem[]>();
  items.forEach((item) => {
    const day = new Date(item.at).toLocaleDateString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long' });
    days.set(day, [...(days.get(day) ?? []), item]);
  });
  return [...days];
}

export default async function DashboardActivityPage({ searchParams }: ActivityPageProps): Promise<React.ReactElement> {
  const [user, params] = await Promise.all([requireUser(), searchParams]);
  const page = Math.max(0, parseInt(params.page ?? '0', 10) || 0);
  // Ask for one extra to know whether there is another page.
  const [{ activity }, found] = await Promise.all([
    getLearnerSnapshot(user.id),
    getRecentActivity(user.id, ACTIVITY_PAGE_SIZE + 1, page * ACTIVITY_PAGE_SIZE),
  ]);
  const items = found.slice(0, ACTIVITY_PAGE_SIZE);
  const pageHref = (to: number): string => (to === 0 ? '/dashboard/activity' : `/dashboard/activity?page=${to}`);

  return (
    <div className="app-page">
      <PageHead title="Activity" text="Everything you have finished, booked and been marked on." />
      {items.length === 0 && page === 0 ? (
        <EmptyPanel
          icon="case"
          title="Nothing here yet"
          text="Finish a lesson, take a quiz or book a webinar, and it will show up here."
          href="/dashboard/learning"
          label="Start learning"
        />
      ) : (
        <div className="app-history">
          <ActivityGrid times={activity} />
          <div>
            {byDay(items).map(([day, entries]) => (
              <section key={day}>
                <h2>{day}</h2>
                <ActivityList items={entries} />
              </section>
            ))}
            {page > 0 || found.length > ACTIVITY_PAGE_SIZE ? (
              <nav className="mu-actions" aria-label="Activity pages">
                {page > 0 ? <LinkButton href={pageHref(page - 1)} label="Newer" variant="secondary" size="md" /> : null}
                {found.length > ACTIVITY_PAGE_SIZE ? <LinkButton href={pageHref(page + 1)} label="Older" variant="secondary" size="md" /> : null}
              </nav>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
