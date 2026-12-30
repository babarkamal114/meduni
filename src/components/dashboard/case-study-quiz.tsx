import type { QuizGuard } from '@/lib/data/quiz-guard';
import { Quiz } from './quiz';

interface CaseStudyQuizProps {
  caseStudyId: string;
  title: string;
  total: number;
  guard: QuizGuard;
  passThresholdPercent: number;
  quizPassed: boolean;
  onBackToOutcome?: () => void;
}

export function CaseStudyQuiz({
  caseStudyId,
  title,
  total,
  guard,
  passThresholdPercent,
  quizPassed,
  onBackToOutcome,
}: CaseStudyQuizProps): React.ReactElement {
  return (
    <Quiz
      kind="case"
      id={caseStudyId}
      title={title}
      total={total}
      guard={guard}
      passPercent={passThresholdPercent}
      alreadyPassed={quizPassed}
      nextHref="/dashboard/learning?show=cases"
      nextLabel="Back to case studies"
      onLeave={onBackToOutcome ? { label: 'Read the outcome again', action: onBackToOutcome } : undefined}
    />
  );
}
