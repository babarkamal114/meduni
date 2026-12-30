import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CaseStudyView } from '@/components/dashboard/case-study-view';
import { requireUser } from '@/lib/auth/requireUser';
import { getCaseStudyById, getCaseStudyQuizPassed } from '@/lib/data/learning';
import { readQuizGuard } from '@/lib/data/quiz-guard';

interface CaseStudyPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: CaseStudyPageProps): Promise<Metadata> {
  return { title: (await getCaseStudyById((await params).id))?.title ?? 'Case study' };
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps): Promise<React.ReactElement> {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const caseStudy = await getCaseStudyById(id);
  if (!caseStudy) notFound();
  const { questions, ...rest } = caseStudy;
  return <CaseStudyView caseStudy={rest} total={questions?.length ?? 0} guard={await readQuizGuard(user.id, id)} quizPassed={await getCaseStudyQuizPassed(user.id, id)} />;
}
