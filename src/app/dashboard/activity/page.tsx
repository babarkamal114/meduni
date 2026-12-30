import type { Metadata } from 'next';
import { ActivityGrid } from '@/components/dashboard/activity-grid';
import { ActivityHistory } from '@/components/dashboard/activity-history';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { requireUser } from '@/lib/auth/requireUser';
import { ACTIVITY_FILTERS, getActivity, type ActivityFilter } from '@/lib/data/activity';
import { getLearnerSnapshot } from '@/lib/data/learner';
import { studySummary } from '@/lib/utils/study';

export const metadata: Metadata = { title: 'Activity' };

interface ActivityPageProps {
  searchParams: Promise<{ show?: string }>;
}

export default async function DashboardActivityPage({ searchParams }: ActivityPageProps): Promise<React.ReactElement> {
  const [user, { show }] = await Promise.all([requireUser(), searchParams]);
  const filter: ActivityFilter = ACTIVITY_FILTERS.find((item) => item === show) ?? 'all';
  const [data, first] = await Promise.all([getLearnerSnapshot(user.id), getActivity(user.id, { filter })]);
  const study = studySummary(data.activity);

  return (
    <div className="app-page">
      <PageHead title="Activity" text="What you have finished, how you scored and what you have booked." />
      {data.tally.all === 0 ? (
        <EmptyPanel
          icon="case"
          title="Nothing here yet"
          text="Finish a lesson, take a quiz or book a webinar, and it will show up here."
          href="/dashboard/learning"
          label="Start learning"
        />
      ) : (
        <div className="app-history">
          <aside>
            <h2>Your last 12 weeks</h2>
            <ActivityGrid study={study} />
            <dl className="app-facts">
              <div>
                <dt>Finished this week</dt>
                <dd>{study.thisWeek}</dd>
              </div>
              <div>
                <dt>Days in a row</dt>
                <dd>{study.run}</dd>
              </div>
              <div>
                <dt>Quiz average</dt>
                <dd>{data.quizAverage === null ? 'None yet' : `${data.quizAverage}%`}</dd>
              </div>
            </dl>
          </aside>
          <ActivityHistory key={`${filter}-${first.items[0]?.key ?? ''}`} filter={filter} first={first} total={data.tally[filter]} />
        </div>
      )}
    </div>
  );
}
