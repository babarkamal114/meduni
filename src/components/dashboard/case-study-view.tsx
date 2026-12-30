'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@astryxdesign/core/Button';
import { CaseStudyQuiz } from '@/components/dashboard/case-study-quiz';
import { LinkButton } from '@/components/marketing/link-button';
import type { CaseStudyItem, CaseStudyStep } from '@/lib/data/learning';
import type { QuizGuard } from '@/lib/data/quiz-guard';
import { RichText } from './rich-text';
import { AppIcon } from './app-icon';

interface CaseStudyViewProps {
  caseStudy: Omit<CaseStudyItem, 'questions'>;
  /** How many quiz questions follow the case. */
  total: number;
  guard: QuizGuard;
  quizPassed: boolean;
}

type Phase = 'intro' | 'case' | 'outcome' | 'quiz';
type Choice = CaseStudyStep['choices'][number];

const BACK = '/dashboard/learning?show=cases';

function Picture({ src, alt }: { src?: string; alt: string }): React.ReactElement | null {
  if (!src) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="app-picture" src={src} alt={alt} />;
}

export function CaseStudyView({ caseStudy, total, guard, quizPassed }: CaseStudyViewProps): React.ReactElement {
  const steps = useMemo(() => caseStudy.steps.filter((step) => step.id !== 'outcome' && step.choices.length > 0), [caseStudy.steps]);
  const hasQuiz = total > 0;
  const { outcome } = caseStudy;
  const hasOutcome = Boolean(outcome.title.trim() || outcome.body.trim());

  const [phase, setPhase] = useState<Phase>('intro');
  const [stepId, setStepId] = useState<string | null>(steps[0]?.id ?? null);
  const [picked, setPicked] = useState<Choice | null>(null);
  const [trail, setTrail] = useState<{ step: string; choice: Choice }[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [phase, stepId]);

  const step = steps.find((item) => item.id === stepId);
  const facts = [caseStudy.specialty, caseStudy.difficulty[0].toUpperCase() + caseStudy.difficulty.slice(1), caseStudy.estimatedTime].filter(Boolean);

  const onwards = (): void => {
    if (!picked || !step) return;
    setTrail((now) => [...now, { step: step.title, choice: picked }]);
    setPicked(null);
    const nextStep = steps.find((item) => item.id === picked.nextStepId);
    if (nextStep) setStepId(nextStep.id);
    else setPhase(hasOutcome ? 'outcome' : hasQuiz ? 'quiz' : 'intro');
  };

  const restart = (): void => {
    setTrail([]);
    setPicked(null);
    setStepId(steps[0]?.id ?? null);
    setPhase(steps.length ? 'case' : 'intro');
  };

  return (
    <div className="app-page is-narrow">
      <Link href={BACK} className="app-back">
        <AppIcon name="back" size={18} />
        Case studies
      </Link>

      {phase === 'intro' ? (
        <article className="app-case">
          <Picture src={caseStudy.coverImageUrl} alt="" />
          <h1 ref={heading} tabIndex={-1}>
            {caseStudy.title}
          </h1>
          <p className="app-meta">{facts.join(', ')}</p>
          {caseStudy.description ? <p className="mu-lead">{caseStudy.description}</p> : null}
          {steps.length === 0 && hasOutcome ? (
            <div className="app-reading">
              <h2>{outcome.title}</h2>
              <p>{outcome.body}</p>
            </div>
          ) : null}
          <div className="mu-actions">
            {steps.length > 0 ? <Button label="Meet the patient" variant="primary" size="lg" onClick={restart} /> : null}
            {hasQuiz ? <Button label={quizPassed ? 'See the quiz' : 'Go to the quiz'} variant={steps.length ? 'secondary' : 'primary'} size="lg" onClick={() => setPhase('quiz')} /> : null}
          </div>
          {steps.length === 0 && !hasQuiz && !hasOutcome ? <p className="app-notice">This case is still being written. Check back soon.</p> : null}
        </article>
      ) : null}

      {phase === 'case' && step ? (
        <article className="app-case" key={step.id}>
          <ol className="app-pips" aria-label={`Step ${steps.indexOf(step) + 1} of ${steps.length}`}>
            {steps.map((item) => (
              <li key={item.id}>
                <i
                  className={trail.some((entry) => entry.step === item.title) ? 'is-answered' : ''}
                  aria-current={item.id === step.id ? 'step' : undefined}
                />
              </li>
            ))}
          </ol>
          <Picture src={step.imageUrl} alt={step.imageAlt || step.title} />
          <h1 ref={heading} tabIndex={-1}>
            {step.title}
          </h1>
          <RichText text={step.narrative} />
          <h2>What would you do?</h2>
          <div className="mu-options">
            {step.choices.map((choice) => {
              const isPicked = picked?.id === choice.id;
              const tone = !isPicked ? '' : choice.correct === false ? 'is-wrong' : 'is-right';
              return (
                <button key={choice.id} type="button" className={tone} aria-pressed={isPicked} onClick={() => setPicked(choice)}>
                  {choice.label}
                  {isPicked && choice.correct !== undefined ? <AppIcon name={choice.correct ? 'check' : 'close'} /> : null}
                </button>
              );
            })}
          </div>
          <div className="app-case-next" aria-live="polite">
            {picked ? (
              <>
                <p>
                  {picked.correct
                    ? 'Good decision.'
                    : picked.correct === false
                      ? 'There is a better option. Pick again, or carry on to see where this leads.'
                      : 'Decision noted.'}
                </p>
                <Button label="Carry on" variant="primary" size="lg" onClick={onwards} />
              </>
            ) : null}
          </div>
        </article>
      ) : null}

      {phase === 'outcome' ? (
        <article className="app-case">
          <Picture src={outcome.imageUrl} alt={outcome.title} />
          <h1 ref={heading} tabIndex={-1}>
            {outcome.title}
          </h1>
          <RichText text={outcome.body} />
          {trail.length > 0 ? (
            <>
              <h2>Your decisions</h2>
              <ol className="app-review">
                {trail.map(({ step: name, choice }, index) => (
                  <li key={index} className={choice.correct === false ? 'is-wrong' : 'is-right'}>
                    <AppIcon name={choice.correct === false ? 'close' : 'check'} />
                    <div>
                      <h3>{name}</h3>
                      <p>{choice.label}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          ) : null}
          <div className="mu-actions">
            {hasQuiz ? <Button label="Take the quiz" variant="primary" size="lg" onClick={() => setPhase('quiz')} /> : <LinkButton href={BACK} label="Back to case studies" />}
            {steps.length > 0 ? <Button label="Run the case again" variant="secondary" size="lg" onClick={restart} /> : null}
          </div>
        </article>
      ) : null}

      {phase === 'quiz' ? (
        <CaseStudyQuiz
          caseStudyId={caseStudy.id}
          title={caseStudy.title}
          total={total}
          guard={guard}
          passThresholdPercent={caseStudy.passThresholdPercent}
          quizPassed={quizPassed}
          onBackToOutcome={hasOutcome ? () => setPhase('outcome') : undefined}
        />
      ) : null}
    </div>
  );
}
