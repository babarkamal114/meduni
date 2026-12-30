import { LinkButton } from '@/components/marketing/link-button';
import type { LearnerCourse } from '@/lib/data/learner';
import { AppIcon } from './app-icon';

/** The last step of a course: the final quiz, and the certificate it leads to. */
export function FinalQuizPanel({ course }: { course: LearnerCourse }): React.ReactElement | null {
  const { finalQuiz: final, certifiedAt } = course;
  if (!final && !certifiedAt) return null;
  const href = `/dashboard/learning/course/${course.slug}/final-quiz`;
  const left = course.modules.filter((module) => module.done < module.total).length;
  const facts = final ? `${final.questions} ${final.questions === 1 ? 'question' : 'questions'}, ${final.passPercent}% to pass.` : '';
  return (
    <section className={`course-final ${certifiedAt ? 'is-done' : final?.isOpen ? 'is-open' : ''}`}>
      <AppIcon name={certifiedAt ? 'certificates' : final?.isOpen ? 'quiz' : 'lock'} size={34} />
      <div>
        <h2>{certifiedAt ? 'Course complete' : 'Final quiz'}</h2>
        <p>
          {certifiedAt
            ? `Your certificate is ready.${final?.bestScore ? ` Your best score in the final quiz is ${final.bestScore}%.` : ''}`
            : final?.isOpen
              ? `${facts} Pass it to earn your certificate.${final.bestScore === null ? '' : ` Your best so far is ${final.bestScore}%.`}`
              : `${facts} ${course.needsBuying ? 'It opens once you finish every module, and passing it earns your certificate.' : `Finish ${left === 1 ? 'the last module' : `the ${left} modules above`} to open it. Passing it earns your certificate.`}`}
        </p>
      </div>
      {certifiedAt ? (
        <div className="mu-actions">
          <LinkButton href={`/dashboard/learning/certificate/${course.id}`} label="See your certificate" />
          {final ? <LinkButton href={href} label="Go over the quiz" variant="secondary" /> : null}
        </div>
      ) : final?.isOpen ? (
        <LinkButton href={href} label={final.bestScore === null ? 'Take the final quiz' : 'Try again'} />
      ) : null}
    </section>
  );
}
