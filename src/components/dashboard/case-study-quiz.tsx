import type { PublicQuestion } from '@/lib/data/learner';
import { Quiz } from './quiz';

interface CaseStudyQuizProps {
  caseStudyId: string;
  title: string;
  questions: PublicQuestion[];
  passThresholdPercent: number;
  quizPassed: boolean;
  onBackToOutcome?: () => void;
}

export function CaseStudyQuiz({
  caseStudyId,
  title,
  questions,
  passThresholdPercent,
  quizPassed,
  onBackToOutcome,
}: CaseStudyQuizProps): React.ReactElement {
  return (
    <Quiz
      kind="case"
      id={caseStudyId}
      title={title}
      questions={questions}
      passPercent={passThresholdPercent}
      alreadyPassed={quizPassed}
      nextHref="/dashboard/learning?show=cases"
      nextLabel="Back to case studies"
      onLeave={onBackToOutcome ? { label: 'Read the outcome again', action: onBackToOutcome } : undefined}
    />
  );
}
