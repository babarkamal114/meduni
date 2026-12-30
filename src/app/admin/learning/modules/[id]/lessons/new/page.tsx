import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonForm, type LessonKind } from '@/components/admin/lesson-form';
import { LessonOutline } from '@/components/admin/lesson-outline';
import { PageHead } from '@/components/dashboard/page-head';
import { getAdminCourse, getAdminModule } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'New lesson' };

interface NewLessonPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string; after?: string }>;
}

export default async function NewLessonPage({ params, searchParams }: NewLessonPageProps): Promise<React.ReactElement> {
  const [{ id }, { type, after }] = await Promise.all([params, searchParams]);
  const parent = await getAdminModule(id);
  if (!parent) notFound();
  const course = parent.courseId ? await getAdminCourse(parent.courseId) : null;
  const back = course ? { href: `/admin/courses/${course.id}#${id}`, label: `${course.title}, ${parent.title}` } : { href: `/admin/learning/modules/${id}/edit`, label: parent.title };
  const kind: LessonKind = type === 'quiz' || type === 'reading' ? type : 'video';
  return (
    <div className="app-page">
      <PageHead title={kind === 'quiz' ? 'New quiz' : 'New lesson'} back={back} />
      <LessonForm key={`${kind}${after ?? ''}`} moduleId={id} startAs={kind} passPercent={parent.passPercent}>
        <LessonOutline module={parent} />
      </LessonForm>
    </div>
  );
}
