import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AddLesson } from '@/components/admin/course-builder';
import { ItemMenu } from '@/components/admin/item-menu';
import { LessonList } from '@/components/admin/lesson-list';
import { ModuleForm } from '@/components/admin/module-form';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { moduleWarning } from '@/lib/admin/warnings';
import { countEmailRecipients, getAdminCourse, getAdminModule, getAnnouncedAt } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Edit module' };

export default async function EditModulePage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const item = await getAdminModule(id);
  if (!item) notFound();
  const { title, isDraft, lessons } = item;
  const viewHref = `/dashboard/learning/module/${item.slug}`;
  const [announcedAt, emailCount, course] = await Promise.all([getAnnouncedAt(id, viewHref), countEmailRecipients(), item.courseId ? getAdminCourse(item.courseId) : null]);
  const back = course ? { href: `/admin/courses/${course.id}`, label: course.title } : { href: '/admin/courses', label: 'Courses' };
  const allDrafts = lessons.length > 0 && lessons.every((lesson) => lesson.isDraft);
  return (
    <div className="app-page">
      <PageHead title={title} back={back}>
        <ItemMenu kind="module" id={id} title={title} isDraft={isDraft} viewHref={viewHref} consequence={moduleWarning(item)} afterDelete={back.href} />
      </PageHead>
      <div className="adm-editor">
        <div>
          <section className="adm-lesson-block">
            <h2>Lessons</h2>
            {lessons.length ? <LessonList module={item} /> : <p className="app-quiet">No lessons yet. Add the first one, then finish with a quiz.</p>}
            <AddLesson moduleId={id} title={title} />
          </section>
          <ModuleForm module={item} />
        </div>
        <aside>
          <PublishPanel
            kind="module"
            id={id}
            title={title}
            isDraft={isDraft}
            viewHref={viewHref}
            issues={allDrafts ? [...item.issues, 'Every lesson is still a draft'] : item.issues}
            announcedAt={announcedAt}
            emailCount={emailCount}
            parentDraft={course?.isDraft ? course.title : undefined}
          />
          <dl className="adm-facts">
            <div>
              <dt>Learners who started</dt>
              <dd>{item.started.toLocaleString('en-GB')}</dd>
            </div>
            <div>
              <dt>Certificates earned</dt>
              <dd>{item.certified.toLocaleString('en-GB')}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
