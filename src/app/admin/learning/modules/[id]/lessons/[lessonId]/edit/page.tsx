import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonForm } from '@/components/admin/lesson-form';
import { LessonMenu } from '@/components/admin/lesson-menu';
import { LessonOutline } from '@/components/admin/lesson-outline';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { countEmailRecipients, getAdminCourse, getAdminModule, getAnnouncedAt } from '@/lib/data/admin';
import { getLessonById } from '@/lib/data/learning';

export const metadata: Metadata = { title: 'Edit lesson' };

export default async function EditLessonPage({ params }: { params: Promise<{ id: string; lessonId: string }> }): Promise<React.ReactElement> {
  const { id, lessonId } = await params;
  const [parent, data] = await Promise.all([getAdminModule(id), getLessonById(lessonId)]);
  const summary = parent?.lessons.find((lesson) => lesson.id === lessonId);
  if (!parent || !data || !summary) notFound();
  const course = parent.courseId ? await getAdminCourse(parent.courseId) : null;
  const hiddenBy = [parent, course].find((item) => item?.isDraft)?.title;
  const back = `/admin/learning/modules/${id}/edit`;
  const viewHref = `/dashboard/learning/module/${parent.slug}/lesson/${lessonId}`;
  const [announcedAt, emailCount] = await Promise.all([getAnnouncedAt(lessonId, viewHref), countEmailRecipients()]);
  return (
    <div className="app-page">
      <PageHead title={data.lesson.title} back={{ href: back, label: parent.title }}>
        <LessonMenu module={{ id, slug: parent.slug }} lesson={summary} afterDelete={back} />
      </PageHead>
      <LessonForm key={lessonId} moduleId={id} lesson={data.lesson}>
        <PublishPanel
          kind="lesson"
          id={lessonId}
          title={data.lesson.title}
          isDraft={summary.isDraft}
          viewHref={viewHref}
          issues={summary.issues}
          announcedAt={announcedAt}
          emailCount={emailCount}
          parentDraft={hiddenBy}
        />
        <LessonOutline module={parent} current={lessonId} />
      </LessonForm>
    </div>
  );
}
