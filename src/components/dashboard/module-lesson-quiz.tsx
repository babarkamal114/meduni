import type { PublicQuestion } from '@/lib/data/learner';
import { Quiz } from './quiz';

interface ModuleLessonQuizProps {
  lessonId: string;
  title: string;
  intro?: string;
  questions: PublicQuestion[];
  passThresholdPercent: number;
  completed: boolean;
  next: { title: string; href: string; isQuiz: boolean } | null;
  courseHref: string;
}

export function ModuleLessonQuiz({ lessonId, passThresholdPercent, completed, next, courseHref, ...rest }: ModuleLessonQuizProps): React.ReactElement {
  return (
    <Quiz
      kind="lesson"
      id={lessonId}
      passPercent={passThresholdPercent}
      alreadyPassed={completed}
      nextHref={next?.href ?? courseHref}
      nextLabel={next ? (next.isQuiz ? 'Take the next quiz' : 'Next lesson') : 'Back to the course'}
      unlocks={next}
      courseHref={courseHref}
      {...rest}
    />
  );
}
