import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CourseBuilder } from '@/components/admin/course-builder';
import { CourseForm } from '@/components/admin/course-form';
import { FinalQuizForm } from '@/components/admin/final-quiz-form';
import { courseIssues, CourseSteps } from '@/components/admin/course-steps';
import { ItemMenu } from '@/components/admin/item-menu';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { courseWarning, insideCourse } from '@/lib/admin/warnings';
import { priceLabel } from '@/lib/orders/paths';
import { countEmailRecipients, getAnnouncedAt, listCourses } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Edit course' };

export default async function EditCoursePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }): Promise<React.ReactElement> {
  const [{ id }, { tab }] = await Promise.all([params, searchParams]);
  const view = tab === 'details' || tab === 'final' ? tab : 'modules';
  const page = `/admin/courses/${id}`;
  const courses = (await listCourses()).courses ?? [];
  const course = courses.find((item) => item.id === id);
  if (!course) notFound();
  const hasBuyers = Boolean(course.pence || course.sold || course.given);
  const finalIssue = course.isDraft || course.finalQuiz?.isLive ? [] : [{ text: 'No final quiz open, so nobody can earn the certificate', href: `${page}?tab=final` }];
  const viewHref = `/dashboard/learning/course/${course.slug}`;
  const [announcedAt, emailCount] = await Promise.all([getAnnouncedAt(id, viewHref), countEmailRecipients()]);
  return (
    <div className="app-page">
      <PageHead title={course.title} back={{ href: '/admin/courses', label: 'Courses' }}>
        <ItemMenu kind="course" id={id} title={course.title} isDraft={course.isDraft} viewHref={viewHref} consequence={courseWarning(course)} afterDelete="/admin/courses" draftsInside={course.drafts} deleteInside={insideCourse(course)} />
      </PageHead>
      <nav className="adm-views" aria-label="Course">
        <Link href={page} aria-current={view === 'modules' ? 'page' : undefined}>
          Modules and lessons
        </Link>
        <Link href={`${page}?tab=final`} aria-current={view === 'final' ? 'page' : undefined}>
          Final quiz
        </Link>
        <Link href={`${page}?tab=details`} aria-current={view === 'details' ? 'page' : undefined}>
          Course details
        </Link>
        {hasBuyers ? <Link href={`${page}/learners`}>People ({course.sold + course.given})</Link> : null}
      </nav>
      <div className="adm-editor">
        <div>
          {view === 'details' ? (
            <CourseForm course={course} />
          ) : view === 'modules' ? (
            <CourseBuilder course={course} others={courses.filter((item) => item.id !== id).map(({ id: other, title }) => ({ id: other, title }))} />
          ) : course.canHaveFinalQuiz ? (
            <FinalQuizForm course={course} />
          ) : (
            <div className="app-notice">
              <p>
                <strong>One step is left before you can add a final quiz.</strong> Open the SQL editor in Supabase, paste in the file below and run it. Nothing you have is deleted.
              </p>
              <p>
                <code>supabase/migrations/20261230190000_final_quiz_and_course_certificates.sql</code>
              </p>
            </div>
          )}
        </div>
        <aside>
          {course.isDraft ? <CourseSteps course={course} /> : null}
          <PublishPanel
            kind="course"
            id={id}
            title={course.title}
            isDraft={course.isDraft}
            viewHref={viewHref}
            issues={course.modules.length ? [...courseIssues(course), ...finalIssue] : course.isDraft ? [] : course.issues}
            announcedAt={announcedAt}
            emailCount={emailCount}
            draftsInside={course.drafts}
          />
          <dl className="adm-facts">
            <div>
              <dt>Price</dt>
              <dd>
                <Link href={`${page}?tab=details#price`}>{priceLabel(course.pence)}</Link>
              </dd>
            </div>
            {course.pence ? (
              <div>
                <dt>Free places</dt>
                <dd>
                  <Link href={`${page}/learners#invite`}>Invite people</Link>
                </dd>
              </div>
            ) : null}
            {hasBuyers ? (
              <div>
                <dt>Sold</dt>
                <dd>{course.sold.toLocaleString('en-GB')}</dd>
              </div>
            ) : null}
            <div>
              <dt>Learners who started</dt>
              <dd>{course.started.toLocaleString('en-GB')}</dd>
            </div>
            <div>
              <dt>Learners who finished</dt>
              <dd>{course.finished.toLocaleString('en-GB')}</dd>
            </div>
            <div>
              <dt>Certificates earned</dt>
              <dd>{course.certified.toLocaleString('en-GB')}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
