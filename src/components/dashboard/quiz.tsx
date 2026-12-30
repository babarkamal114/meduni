'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { gradeQuiz, openQuiz, type QuizKind, type QuizResult } from '@/app/dashboard/learning/actions';
import { LinkButton } from '@/components/marketing/link-button';
import type { PublicQuestion } from '@/lib/data/learner';
import type { QuizGuard } from '@/lib/data/quiz-guard';
import { AppIcon } from './app-icon';
import { Unlocked } from './lesson-complete-button';
import { QuizCover, QuizLocked, QuizRules } from './quiz-parts';
import { RichText } from './rich-text';
import { useQuizGuard } from './use-quiz-guard';

export interface QuizProps {
  kind: QuizKind;
  id: string;
  title: string;
  intro?: string;
  /** How many questions there are. The questions themselves only arrive once someone starts. */
  total: number;
  guard: QuizGuard;
  passPercent: number;
  alreadyPassed: boolean;
  nextHref: string;
  nextLabel: string;
  /** For lesson quizzes: what passing opens. */
  unlocks?: { title: string; href: string; isQuiz: boolean } | null;
  courseHref?: string;
  /** Where to read up again after a miss. */
  reviewHref?: string;
  bestScore?: number | null;
  onLeave?: { label: string; action: () => void };
}

const LETTERS = 'ABCDEFGH';

/** One quiz for lessons, weekly materials and case studies. Marked on the server. */
export function Quiz(props: QuizProps): React.ReactElement {
  const { kind, id, title, intro, total, guard, passPercent, alreadyPassed, nextHref, nextLabel, unlocks, courseHref, reviewHref, bestScore = null, onLeave } = props;
  const router = useRouter();
  const [phase, setPhase] = useState<'passed' | 'start' | 'asking' | 'marking' | 'result'>(alreadyPassed ? 'passed' : 'start');
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [lockedUntil, setLockedUntil] = useState(guard.lockedUntil);
  const [isOpening, setIsOpening] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Answers are kept in this tab, so leaving halfway or a refresh does not lose them.
  const isKept = kind === 'lesson' || kind === 'final';
  const memory = `meduni:quiz:${id}`;
  useEffect(() => {
    if (!isKept || alreadyPassed) return;
    try {
      setAnswers(JSON.parse(sessionStorage.getItem(memory) ?? '{}') as Record<string, string>);
    } catch {
      // Nothing saved, or storage is off.
    }
    // Only when the quiz opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!isKept) return;
    try {
      if (phase === 'asking' && Object.keys(answers).length) sessionStorage.setItem(memory, JSON.stringify(answers));
      if (phase === 'result') sessionStorage.removeItem(memory);
    } catch {
      // Storage is off. The quiz still works.
    }
  }, [answers, isKept, memory, phase]);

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

  const shut = (until: string): void => {
    try {
      sessionStorage.removeItem(memory);
    } catch {
      // Storage is off, so there was nothing kept.
    }
    setLockedUntil(until);
    setQuestions([]);
    setAnswers({});
  };

  /** Gets the questions and shows the first one that has no answer. */
  const begin = async (kept: Record<string, string>): Promise<void> => {
    setError(null);
    setIsOpening(true);
    const opened = await openQuiz(kind, id).catch(() => ({ error: 'The quiz could not be opened. Check your connection and try again.' }));
    setIsOpening(false);
    if ('error' in opened) return setError(opened.error);
    if ('lockedUntil' in opened) return shut(opened.lockedUntil);
    // The quiz may have changed since these answers were saved.
    const still = opened.questions.filter((item) => item.options.some((option) => option.id === kept[item.id]));
    const usable = Object.fromEntries(still.map((item) => [item.id, kept[item.id]]));
    moved.current = true;
    setQuestions(opened.questions);
    setAnswers(usable);
    setResult(null);
    setIndex(Math.max(0, opened.questions.findIndex((item) => !usable[item.id])));
    setPhase('asking');
  };
  const restart = (): void => void begin({});

  const { cover, note, uncover } = useQuizGuard({ quizId: id, isAnswering: phase === 'asking' && !lockedUntil, isShown: ['asking', 'marking', 'result'].includes(phase) && !lockedUntil, onLock: shut });

  const submit = async (): Promise<void> => {
    setError(null);
    setPhase('marking');
    try {
      const graded = await gradeQuiz(kind, id, answers);
      if (graded.lockedUntil) return shut(graded.lockedUntil);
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
    if (phase !== 'asking' || !question || cover) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return;
      if ((event.target as HTMLElement).closest('input, textarea, select')) return;
      const letter = LETTERS.indexOf(event.key.toUpperCase());
      const choice = question.options[letter >= 0 ? letter : Number(event.key) - 1];
      if (choice) setAnswers((now) => ({ ...now, [question.id]: choice.id }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, question, cover]);

  if (total === 0) {
    return (
      <section className="app-quiz">
        <h1>{title}</h1>
        <p>There are no questions in this quiz yet. Check back soon.</p>
      </section>
    );
  }

  if (lockedUntil) return <QuizLocked title={title} until={lockedUntil} reviewHref={reviewHref} />;

  const problem = error ? (
    <p role="alert" className="mu-error">
      {error}
    </p>
  ) : null;

  if (phase === 'start') {
    return (
      <section className="app-quiz quiz-start">
        <h1>{title}</h1>
        {intro ? <RichText text={intro} /> : null}
        <dl>
          <div>
            <dt>Questions</dt>
            <dd>{total}</dd>
          </div>
          <div>
            <dt>To pass</dt>
            <dd>{passPercent}%</dd>
          </div>
          <div>
            <dt>{bestScore === null ? 'Attempts' : 'Your best so far'}</dt>
            <dd>{bestScore === null ? 'No limit' : `${bestScore}%`}</dd>
          </div>
        </dl>
        <p>{bestScore === null ? 'There is no time limit. You see how you did at the end.' : 'You can take it as many times as you need.'}</p>
        <QuizRules isWarned={guard.isWarned} />
        {problem}
        <div className="mu-actions">
          <Button
            label={answered ? `Carry on, ${answered} of ${total} answered` : bestScore === null ? 'Start the quiz' : 'Try again'}
            variant="primary"
            size="lg"
            isLoading={isOpening}
            onClick={() => void begin(answers)}
          />
          {answered ? <Button label="Start again" variant="secondary" size="lg" isDisabled={isOpening} onClick={restart} /> : null}
        </div>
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
        {problem}
        <div className="mu-actions">
          <LinkButton href={nextHref} label={nextLabel} />
          <Button label="Take it again" variant="secondary" size="lg" onClick={() => setPhase('start')} />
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
          {!result.passed && reviewHref ? <LinkButton href={reviewHref} label="Back to the lessons" variant="secondary" /> : null}
          {onLeave ? <Button label={onLeave.label} variant="secondary" size="lg" onClick={onLeave.action} /> : null}
        </div>
        {problem}
        <h2>Your answers</h2>
        {!result.passed ? <p>The right answers appear here once you pass. {missed === 1 ? 'One question' : `${missed} questions`} to look at again.</p> : null}
        {cover ? <QuizCover cover={cover} onDone={uncover} /> : null}
        <div className="quiz-safe" hidden={Boolean(cover)}>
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
        </div>
        {note ? <p role="status" className="quiz-note">{note}</p> : null}
      </section>
    );
  }

  if (cover) {
    return (
      <section className="app-quiz">
        <QuizCover cover={cover} onDone={uncover} />
      </section>
    );
  }

  return (
    <section className="app-quiz">
      <p className="app-quiz-title">{title}</p>
      {intro && index === 0 && !isKept ? <div className="app-quiz-intro">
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
      <div className="app-question quiz-safe" key={question.id}>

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
      {problem}
      {note ? <p role="status" className="quiz-note">{note}</p> : null}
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
