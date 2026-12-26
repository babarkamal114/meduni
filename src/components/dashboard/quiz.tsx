'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { gradeQuiz, type QuizKind, type QuizResult } from '@/app/dashboard/learning/actions';
import { LinkButton } from '@/components/marketing/link-button';
import type { PublicQuestion } from '@/lib/data/learner';
import { AppIcon } from './app-icon';
import { Unlocked } from './lesson-complete-button';
import { RichText } from './rich-text';

export interface QuizProps {
  kind: QuizKind;
  id: string;
  title: string;
  intro?: string;
  questions: PublicQuestion[];
  passPercent: number;
  alreadyPassed: boolean;
  nextHref: string;
  nextLabel: string;
  /** For lesson quizzes: what passing opens. */
  unlocks?: { title: string; href: string; isQuiz: boolean } | null;
  courseHref?: string;
  onLeave?: { label: string; action: () => void };
}

const LETTERS = 'ABCDEFGH';

/** One quiz for lessons, weekly materials and case studies. Marked on the server. */
export function Quiz(props: QuizProps): React.ReactElement {
  const { kind, id, title, intro, questions, passPercent, alreadyPassed, nextHref, nextLabel, unlocks, courseHref, onLeave } = props;
  const router = useRouter();
  const [phase, setPhase] = useState<'passed' | 'asking' | 'marking' | 'result'>(alreadyPassed ? 'passed' : 'asking');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const total = questions.length;
  const question = questions[index];
  const answered = Object.keys(answers).length;
  const isLast = index === total - 1;

  const go = (next: number): void => {
    moved.current = true;
    setIndex(next);
  };

  // Move focus to the new question or result, but not on first load.
  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [index, phase]);

  const restart = (): void => {
    moved.current = true;
    setAnswers({});
    setResult(null);
    setError(null);
    setIndex(0);
    setPhase('asking');
  };

  const submit = async (): Promise<void> => {
    setError(null);
    setPhase('marking');
    try {
      const graded = await gradeQuiz(kind, id, answers);
      if (graded.error) throw new Error(graded.error);
      moved.current = true;
      setResult(graded);
      setPhase('result');
      if (graded.passed) router.refresh();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Your answers could not be sent. Try again.');
      setPhase('asking');
    }
  };

  const advance = (): void => {
    if (!isLast) return go(index + 1);
    const missing = questions.findIndex((item) => !answers[item.id]);
    if (missing >= 0) return go(missing);
    void submit();
  };

  useEffect(() => {
    if (phase !== 'asking' || !question) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return;
      if ((event.target as HTMLElement).closest('input, textarea, select')) return;
      const letter = LETTERS.indexOf(event.key.toUpperCase());
      const choice = question.options[letter >= 0 ? letter : Number(event.key) - 1];
      if (choice) setAnswers((now) => ({ ...now, [question.id]: choice.id }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, question]);

  if (total === 0) {
    return (
      <section className="app-quiz">
        <h1>{title}</h1>
        <p>There are no questions in this quiz yet. Check back soon.</p>
      </section>
    );
  }

  if (phase === 'passed') {
    return (
      <section className="app-quiz">
        <h1>{title}</h1>
        <p className="app-verdict is-pass">
          <AppIcon name="check" /> You have passed this quiz.
        </p>
        <div className="mu-actions">
          <LinkButton href={nextHref} label={nextLabel} />
          <Button label="Take it again" variant="secondary" size="lg" onClick={restart} />
        </div>
      </section>
    );
  }

  if (phase === 'result' && result) {
    const missed = total - result.correct.length;
    return (
      <section className="app-quiz">
        <h1 ref={heading} tabIndex={-1}>
          {result.passed ? 'You passed' : 'Not quite there yet'}
        </h1>
        <p>
          You got {result.correct.length} of {total} right, which is {result.percent}%. The pass mark is {passPercent}%.
        </p>
        <div className="app-score" role="img" aria-label={`Score ${result.percent}%, pass mark ${passPercent}%`}>
          <i style={{ width: `${result.percent}%` }} className={result.passed ? 'is-pass' : ''} />
          <b style={{ left: `${passPercent}%` }} />
        </div>
        {result.progress && courseHref ? <Unlocked progress={result.progress} next={unlocks ?? null} courseHref={courseHref} /> : null}
        <div className="mu-actions">
          {result.passed ? result.progress ? null : <LinkButton href={nextHref} label={nextLabel} /> : <Button label="Try again" variant="primary" size="lg" onClick={restart} />}
          {result.passed ? <Button label="Take it again" variant="secondary" size="lg" onClick={restart} /> : null}
          {onLeave ? <Button label={onLeave.label} variant="secondary" size="lg" onClick={onLeave.action} /> : null}
        </div>
        <h2>Your answers</h2>
        {!result.passed ? <p>The right answers appear here once you pass. {missed === 1 ? 'One question' : `${missed} questions`} to look at again.</p> : null}
        <ol className="app-review">
          {questions.map((item) => {
            const right = result.correct.includes(item.id);
            const label = (optionId?: string): string => item.options.find((option) => option.id === optionId)?.label ?? 'No answer';
            return (
              <li key={item.id} className={right ? 'is-right' : 'is-wrong'}>
                <AppIcon name={right ? 'check' : 'close'} />
                <div>
                  <h3>{item.question}</h3>
                  <p>
                    {right ? 'Correct' : 'Your answer'}: {label(answers[item.id])}
                  </p>
                  {!right && result.answerKey?.[item.id] ? <p>Right answer: {label(result.answerKey[item.id])}</p> : null}
                  {result.explanations?.[item.id] ? <p>{result.explanations[item.id]}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  return (
    <section className="app-quiz">
      <p className="app-quiz-title">{title}</p>
      {intro && index === 0 ? <div className="app-quiz-intro">
          <RichText text={intro} />
        </div> : null}
      <ol className="app-pips" aria-label="Questions">
        {questions.map((item, position) => (
          <li key={item.id}>
            <button
              type="button"
              className={answers[item.id] ? 'is-answered' : ''}
              aria-current={position === index ? 'step' : undefined}
              aria-label={`Question ${position + 1}${answers[item.id] ? ', answered' : ''}`}
              onClick={() => go(position)}
            />
          </li>
        ))}
      </ol>
      <div className="app-question" key={question.id}>
        <h1 ref={heading} tabIndex={-1}>
          {question.question}
        </h1>
        <div role="radiogroup" aria-label={question.question}>
          {question.options.map((option, position) => {
            const picked = answers[question.id] === option.id;
            return (
              <label key={option.id} className={picked ? 'is-picked' : ''}>
                <input
                  type="radio"
                  name={question.id}
                  checked={picked}
                  onChange={() => setAnswers((now) => ({ ...now, [question.id]: option.id }))}
                />
                <kbd>{LETTERS[position]}</kbd>
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </div>
      {error ? (
        <p role="alert" className="mu-error">
          {error}
        </p>
      ) : null}
      <footer>
        <Button label="Previous" variant="ghost" size="lg" isDisabled={index === 0} onClick={() => go(index - 1)} />
        <span>
          Question {index + 1} of {total}
        </span>
        <Button
          label={!isLast ? 'Next question' : answered < total ? 'Go to unanswered' : 'Submit answers'}
          variant="primary"
          size="lg"
          isLoading={phase === 'marking'}
          isDisabled={!answers[question.id]}
          onClick={advance}
        />
      </footer>
    </section>
  );
}
