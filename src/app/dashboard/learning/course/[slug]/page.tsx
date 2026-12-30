import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BuyCourse } from '@/components/dashboard/buy-course';
import { FinalQuizPanel } from '@/components/dashboard/final-quiz-panel';
import { CourseModules } from '@/components/dashboard/course-modules';
import { PageHead } from '@/components/dashboard/page-head';
import { pulseGroups } from '@/components/dashboard/pulse-groups';
import { PulseTrack } from '@/components/dashboard/pulse-track';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot, type LearnerCourse, type LearnerLesson } from '@/lib/data/learner';
import { priceLabel } from '@/lib/orders/paths';
import { isFinalNext } from '@/lib/utils/final-quiz';
import { roughTime } from '@/lib/utils/duration';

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

const kindOf = (lesson: LearnerLesson): string => (lesson.isQuiz ? 'Quiz' : lesson.isVideo ? 'Video' : 'Reading');
const sayTime = (text: string): string => text[0].toUpperCase() + text.slice(1);

const RULES = {
  course: 'Lessons open one at a time. Finish one to unlock the next.',
  module: 'Start any module. Inside each one, finish a lesson to unlock the next.',
  off: 'Every lesson is open. Take them in any order.',
};

export default async function CoursePage({ params }: CoursePageProps): Promise<React.ReactElement> {
  const course = await load(params);
  if (!course) notFound();
  const { next } = course;
  const size = `${course.total} ${course.total === 1 ? 'lesson' : 'lessons'}`;
  return (
    <div className="app-page">
      <PageHead title={course.title} text={course.description} back={{ href: '/dashboard/learning', label: 'My learning' }} />
      {course.total === 0 ? (
        <p className="app-quiet">Lessons for this course are being written.</p>
      ) : (
        <>
          {course.needsBuying ? (
            <section className="course-top course-buy" aria-label="Buy this course">
              <div>
                <p className="course-percent">{priceLabel(course.pence)}</p>
                <div>
                  <h2>Buy it once, then start straight away</h2>
                  <p>{[size, course.minutes ? roughTime(course.minutes) : '', course.finalQuiz ? 'a certificate at the end' : ''].filter(Boolean).join(', ')}. No subscription.</p>
                </div>
                <BuyCourse slug={course.slug} title={course.title} pence={course.pence} facts={[size, ...(course.finalQuiz ? ['A certificate when you pass the final quiz'] : []), 'Pay once, with no subscription']} />
              </div>
            </section>
          ) : (
          <section className="course-top" aria-label="Your progress">
            <div>
              <p className="course-percent">
                {course.percent}
                <small>%</small>
              </p>
              <div>
                <h2>{next ? `${course.done ? 'Next' : 'Starts with'}: ${next.lesson.title}` : isFinalNext(course) ? 'Next: the final quiz' : 'Course finished'}</h2>
                <p>
                  {next
                    ? `${next.module.title}. ${kindOf(next.lesson)}${next.lesson.duration && next.lesson.duration !== 'TBA' ? `, ${next.lesson.duration}` : ''}.`
                    : isFinalNext(course)
                      ? 'Every module is finished. Pass the final quiz to earn your certificate.'
                      : 'Well done. You can go back to any lesson whenever you like.'}
                </p>
              </div>
              {next ? (
                <LinkButton
                  href={`/dashboard/learning/module/${next.module.slug}/lesson/${next.lesson.id}`}
                  label={course.done === 0 ? 'Start the course' : next.lesson.isQuiz ? 'Take the quiz' : 'Continue'}
                />
              ) : isFinalNext(course) ? (
                <LinkButton href={`/dashboard/learning/course/${course.slug}/final-quiz`} label="Take the final quiz" />
              ) : course.certifiedAt ? (
                <LinkButton href={`/dashboard/learning/certificate/${course.id}`} label="See your certificate" />
              ) : null}
            </div>
            <PulseTrack groups={pulseGroups(course)} caption={course.minutesLeft ? `${sayTime(roughTime(course.minutesLeft))} left` : course.done === course.total ? 'Every lesson finished' : undefined} />
          </section>
          )}
          <div className="course-plan">
            <h2>
              {course.modules.length} {course.modules.length === 1 ? 'module' : 'modules'}, {course.total} {course.total === 1 ? 'lesson' : 'lessons'}
            </h2>
            <p>{course.needsBuying ? 'This is everything inside.' : RULES[course.lockMode]}</p>
          </div>
          <CourseModules course={course} />
          <FinalQuizPanel course={course} />
        </>
      )}
    </div>
  );
}
