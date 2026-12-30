import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { Quiz } from '@/components/dashboard/quiz';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { readFinalQuizzes } from '@/lib/data/final-quiz';
import { getLearnerSnapshot } from '@/lib/data/learner';
import { readQuizGuard } from '@/lib/data/quiz-guard';
import { openFiles } from '@/lib/storage/files';

export const metadata: Metadata = { title: 'Final quiz' };

export default async function FinalQuizPage({ params }: { params: Promise<{ slug: string }> }): Promise<React.ReactElement> {
  const [{ slug }, user] = await Promise.all([params, requireUser()]);
  const course = (await getLearnerSnapshot(user.id)).courses.find((item) => item.slug === slug);
  const final = course?.finalQuiz;
  if (!course || !final) notFound();
  const courseHref = `/dashboard/learning/course/${course.slug}`;
  const unfinished = course.modules.filter((module) => module.done < module.total);
  const [guard, quizzes] = await Promise.all([readQuizGuard(user.id, course.id), readFinalQuizzes()]);
  return (
    <div className="app-page is-narrow">
      <Link href={courseHref} className="app-back">
        <AppIcon name="back" size={18} />
        {course.title}
      </Link>
      {final.isOpen ? (
        <Quiz
          kind="final"
          id={course.id}
          title="Final quiz"
          intro={openFiles(quizzes?.get(course.id)?.intro) || undefined}
          total={final.questions}
          guard={guard}
          passPercent={final.passPercent}
          alreadyPassed={final.passed}
          bestScore={final.bestScore}
          nextHref={course.certifiedAt ? `/dashboard/learning/certificate/${course.id}` : courseHref}
          nextLabel={course.certifiedAt ? 'See your certificate' : 'Back to the course'}
          courseHref={courseHref}
          reviewHref={courseHref}
        />
      ) : (
        <section className="lesson-shut">
          <AppIcon name="lock" size={44} />
          <h1>Final quiz</h1>
          {course.needsBuying ? (
            <p>Buy the course and finish its modules to open this.</p>
          ) : (
            <>
              <p>This opens once you finish every module. Still to do:</p>
              <ul>
                {unfinished.map((module) => (
                  <li key={module.id}>
                    <Link href={`${courseHref}#${module.slug}`}>{module.title}</Link>, {module.total - module.done} {module.total - module.done === 1 ? 'lesson' : 'lessons'} left
                  </li>
                ))}
              </ul>
            </>
          )}
          <LinkButton href={courseHref} label="Back to the course" />
        </section>
      )}
    </div>
  );
}
