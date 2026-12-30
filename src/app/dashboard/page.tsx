import type { Metadata } from 'next';
import { OverviewContent } from '@/components/dashboard/overview-content';
import { requireUser } from '@/lib/auth/requireUser';
import { getActivity } from '@/lib/data/activity';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Overview' };

export default async function DashboardPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const [data, recent] = await Promise.all([getLearnerSnapshot(user.id), getActivity(user.id, { size: 5 })]);
  return <OverviewContent name={user.full_name} data={data} recent={recent.items} />;
}
