import type { Metadata } from 'next';
import { OverviewContent } from '@/components/dashboard/overview-content';
import { requireUser } from '@/lib/auth/requireUser';
import { getRecentActivity } from '@/lib/data/dashboard';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Overview' };

export default async function DashboardPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [data, activities] = await Promise.all([getLearnerSnapshot(user.id), getRecentActivity(user.id, 4)]);
  return <OverviewContent name={user.full_name} data={data} activities={activities} />;
}
