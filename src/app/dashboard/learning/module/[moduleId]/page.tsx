import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot } from '@/lib/data/learner';

interface ModulePageProps {
  params: Promise<{ moduleId: string }>;
}

/** Modules now live on their course page. This keeps older links and notifications working. */
export default async function ModulePage({ params }: ModulePageProps): Promise<never> {
  const [{ moduleId }, user] = await Promise.all([params, requireUser()]);
  for (const withDrafts of user.role === 'admin' ? [false, true] : [false]) {
    const { courses } = await getLearnerSnapshot(user.id, withDrafts);
    const course = courses.find((entry) => entry.modules.some((module) => module.slug === moduleId));
    if (course) redirect(`/dashboard/learning/course/${course.slug}#${moduleId}`);
  }
  notFound();
}
