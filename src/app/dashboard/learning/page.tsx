import type { Metadata } from 'next';
import { LearningBrowser, type LearningTab } from '@/components/dashboard/learning-browser';
import { PageHead } from '@/components/dashboard/page-head';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'My learning' };

interface PageProps {
  searchParams: Promise<{ show?: string }>;
}

export default async function DashboardLearningPage({ searchParams }: PageProps): Promise<React.ReactElement> {
  const [user, { show }] = await Promise.all([requireUser(), searchParams]);
  const { courses, cases, materials } = await getLearnerSnapshot(user.id);
  const initialTab: LearningTab = show === 'cases' || show === 'materials' ? show : 'courses';
  return (
    <div className="app-page">
      <PageHead title="My learning" text="Work through a course one lesson at a time. Case studies and weekly materials are there for practice." />
      <LearningBrowser key={initialTab} courses={courses} cases={cases} materials={materials} initialTab={initialTab} />
    </div>
  );
}
