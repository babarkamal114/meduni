import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseBuilder } from '@/components/admin/course-builder';
import { CourseForm } from '@/components/admin/course-form';
import { ItemMenu } from '@/components/admin/item-menu';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { courseWarning } from '@/lib/admin/warnings';
import { countEmailRecipients, getAnnouncedAt, listCourses } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Edit course' };

export default async function EditCoursePage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const courses = (await listCourses()).courses ?? [];
  const course = courses.find((item) => item.id === id);
  if (!course) notFound();
  const viewHref = `/dashboard/learning/course/${course.slug}`;
  const [announcedAt, emailCount] = await Promise.all([getAnnouncedAt(id, viewHref), countEmailRecipients()]);
  return (
    <div className="app-page">
      <PageHead title={course.title} back={{ href: '/admin/courses', label: 'Courses' }}>
        <ItemMenu kind="course" id={id} title={course.title} isDraft={course.isDraft} viewHref={viewHref} consequence={courseWarning(course)} afterDelete="/admin/courses" />
      </PageHead>
      <div className="adm-editor">
        <div>
          <CourseBuilder course={course} others={courses.filter((item) => item.id !== id).map(({ id: other, title }) => ({ id: other, title }))} />
          <CourseForm course={course} />
        </div>
        <aside>
          <PublishPanel
            kind="course"
            id={id}
            title={course.title}
            isDraft={course.isDraft}
            viewHref={viewHref}
            issues={course.issues}
            announcedAt={announcedAt}
            emailCount={emailCount}
            draftsInside={course.drafts}
          />
          <dl className="adm-facts">
            <div>
              <dt>Learners who started</dt>
              <dd>{course.started.toLocaleString('en-GB')}</dd>
            </div>
            <div>
              <dt>Learners who finished</dt>
              <dd>{course.finished.toLocaleString('en-GB')}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
