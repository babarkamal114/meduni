import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CourseModules } from '@/components/dashboard/course-modules';
import { PageHead } from '@/components/dashboard/page-head';
import { pulseGroups } from '@/components/dashboard/pulse-groups';
import { PulseTrack } from '@/components/dashboard/pulse-track';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot, type LearnerCourse } from '@/lib/data/learner';

interface CoursePageProps {
  params: Promise<{ slug: string }>;
}

async function load(params: CoursePageProps['params']): Promise<LearnerCourse | undefined> {
  const [{ slug }, user] = await Promise.all([params, requireUser()]);
  const find = async (withDrafts: boolean): Promise<LearnerCourse | undefined> =>
    (await getLearnerSnapshot(user.id, withDrafts)).courses.find((course) => course.slug === slug);
  // Drafts are left out, but an admin can still open one to preview it.
  return (await find(false)) ?? (user.role === 'admin' ? find(true) : undefined);
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  return { title: (await load(params))?.title ?? 'Course' };
}

const RULES = {
  course: 'Lessons open one at a time. Finish one to unlock the next.',
  module: 'Start any module. Inside each one, finish a lesson to unlock the next.',
  off: 'Every lesson is open. Take them in any order.',
};

export default async function CoursePage({ params }: CoursePageProps): Promise<React.ReactElement> {
  const course = await load(params);
  if (!course) notFound();
  const { next } = course;
  return (
    <div className="app-page">
      <PageHead title={course.title} text={course.description} back={{ href: '/dashboard/learning', label: 'My learning' }} />
      {course.total === 0 ? (
        <p className="app-quiet">Lessons for this course are being written.</p>
      ) : (
        <>
          <section className="course-top" aria-label="Your progress">
            <div>
              <p className="course-percent">
                {course.percent}
                <small>%</small>
              </p>
              <div>
                <h2>{next ? (course.done ? next.lesson.title : 'Ready when you are') : 'Course finished'}</h2>
                <p>{next ? RULES[course.lockMode] : 'You can go back to any lesson whenever you like.'}</p>
              </div>
              {next ? (
                <LinkButton
                  href={`/dashboard/learning/module/${next.module.slug}/lesson/${next.lesson.id}`}
                  label={course.done === 0 ? 'Start the course' : next.lesson.isQuiz ? 'Take the quiz' : 'Continue'}
                />
              ) : null}
            </div>
            <PulseTrack groups={pulseGroups(course)} />
          </section>
          <CourseModules course={course} />
        </>
      )}
    </div>
  );
}
