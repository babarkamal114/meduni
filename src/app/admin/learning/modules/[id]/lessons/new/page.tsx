import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonForm, type LessonKind } from '@/components/admin/lesson-form';
import { LessonOutline } from '@/components/admin/lesson-outline';
import { PageHead } from '@/components/dashboard/page-head';
import { getAdminModule } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'New lesson' };

interface NewLessonPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string }>;
}

export default async function NewLessonPage({ params, searchParams }: NewLessonPageProps): Promise<React.ReactElement> {
  const [{ id }, { type }] = await Promise.all([params, searchParams]);
  const parent = await getAdminModule(id);
  if (!parent) notFound();
  const kind: LessonKind = type === 'quiz' || type === 'reading' ? type : 'video';
  return (
    <div className="app-page">
      <PageHead title={kind === 'quiz' ? 'New quiz' : 'New lesson'} back={{ href: `/admin/learning/modules/${id}/edit`, label: parent.title }} />
      <LessonForm key={kind} moduleId={id} startAs={kind}>
        <LessonOutline module={parent} />
      </LessonForm>
    </div>
  );
}
