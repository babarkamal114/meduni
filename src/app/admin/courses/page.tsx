import type { Metadata } from 'next';
import { LooseModules } from '@/components/admin/course-builder';
import { CourseList } from '@/components/admin/course-list';
import { ModuleList } from '@/components/admin/module-list';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { listCourses } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Courses' };

export default async function AdminCoursesPage(): Promise<React.ReactElement> {
  const { courses, loose } = await listCourses();
  if (!courses) {
    return (
      <div className="app-page">
        <PageHead title="Courses" />
        <div className="app-notice">
          <p>
            <strong>One step is left before you can add courses.</strong> Open the SQL editor in Supabase, paste in the file below and run it. Your modules, lessons and learner progress are kept.
          </p>
          <p>
            <code>supabase/migrations/20261226150000_courses_and_lesson_locks.sql</code>
          </p>
        </div>
        {loose.length ? <ModuleList modules={loose} /> : null}
      </div>
    );
  }
  return (
    <div className="app-page">
      <PageHead title="Courses" text={courses.length > 1 ? 'Learners see courses in this order. Drag one to move it.' : undefined}>
        {courses.length ? <LinkButton href="/admin/courses/new" label="Add course" size="md" /> : null}
      </PageHead>
      {courses.length ? (
        <CourseList courses={courses} />
      ) : (
        <EmptyPanel icon="notes" title="No courses yet" text="A course holds modules, and each module holds lessons and quizzes." href="/admin/courses/new" label="Add course" />
      )}
      {loose.length ? <LooseModules modules={loose} courses={courses.map(({ id, title }) => ({ id, title }))} /> : null}
    </div>
  );
}
