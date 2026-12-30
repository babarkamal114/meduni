'use client';

import { useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextArea } from '@astryxdesign/core/TextArea';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { QuizQuestion } from '@/lib/data/learning';

const LETTERS = 'ABCDEF';
const newId = (): string => Math.random().toString(36).slice(2, 10);

export function emptyQuestion(): QuizQuestion {
  return { id: newId(), question: '', explanation: '', options: Array.from({ length: 4 }, () => ({ id: newId(), label: '', correct: false })) };
}

/** Saved questions, ready to edit. Older quizzes can have two right answers, so only the first is kept. */
export function toEditable(questions: QuizQuestion[] = []): QuizQuestion[] {
  return questions.map((question) => {
    const right = question.options.findIndex((option) => option.correct);
    const options = question.options.map((option, index) => ({ ...option, correct: index === right }));
    // A half-written question gets its empty lines back. The ids are fixed, so opening one never counts as a change.
    while (question.options.length < 2 && options.length < 4) options.push({ id: `${question.id}-${options.length}`, label: '', correct: false });
    return { ...question, explanation: question.explanation ?? '', options };
  });
}

/** Empty answer lines are left out rather than reported as mistakes. */
export function toSaved(questions: QuizQuestion[]): QuizQuestion[] {
  return questions
    .map((question) => ({ ...question, options: question.options.filter((option) => option.label.trim()) }))
    .filter((question) => question.question.trim() || question.options.length > 0);
}

export function QuizBuilder({ questions, onChange }: { questions: QuizQuestion[]; onChange: (questions: QuizQuestion[]) => void }): React.ReactElement {
  const list = useRef<HTMLOListElement>(null);
  const edit = (index: number, change: Partial<QuizQuestion>): void => onChange(questions.map((item, at) => (at === index ? { ...item, ...change } : item)));
  const focusLast = (selector: string, index?: number): void =>
    void requestAnimationFrame(() => {
      const row = index === undefined ? list.current?.lastElementChild : list.current?.children[index];
      [...(row?.querySelectorAll<HTMLElement>(selector) ?? [])].at(-1)?.focus();
    });
  const move = (index: number, by: number): void => {
    const next = [...questions];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    onChange(next);
  };

  return (
    <div className="adm-quiz">
      <ol ref={list}>
        {questions.map((item, index) => (
          <li key={item.id}>
            <div className="adm-quiz-head">
              <h3>Question {index + 1}</h3>
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move question ${index + 1} up`}>
                <AppIcon name="up" size={20} />
              </button>
              <button type="button" onClick={() => move(index, 1)} disabled={index === questions.length - 1} aria-label={`Move question ${index + 1} down`}>
                <AppIcon name="down" size={20} />
              </button>
              <button type="button" onClick={() => onChange(questions.filter((_, at) => at !== index))} aria-label={`Delete question ${index + 1}`}>
                <AppIcon name="bin" size={20} />
              </button>
            </div>
            <TextArea label={`Question ${index + 1}`} isLabelHidden placeholder="Type the question" rows={2} width="100%" value={item.question} onChange={(question) => edit(index, { question })} />
            <div role="radiogroup" aria-label={`Right answer to question ${index + 1}`} className="adm-options">
              {item.options.map((option, position) => (
                <div key={option.id} className={option.correct ? 'is-right' : ''}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={option.correct}
                    aria-label={`${LETTERS[position]} is the right answer`}
                    onClick={() => edit(index, { options: item.options.map((other) => ({ ...other, correct: other.id === option.id })) })}
                  >
                    {option.correct ? <AppIcon name="check" size={18} /> : LETTERS[position]}
                  </button>
                  <input
                    aria-label={`Answer ${LETTERS[position]}`}
                    placeholder={`Answer ${LETTERS[position]}`}
                    value={option.label}
                    maxLength={400}
                    onChange={(event) => edit(index, { options: item.options.map((other) => (other.id === option.id ? { ...other, label: event.target.value } : other)) })}
                  />
                  {item.options.length > 2 ? (
                    <button type="button" className="adm-plain" aria-label={`Remove answer ${LETTERS[position]}`} onClick={() => edit(index, { options: item.options.filter((other) => other.id !== option.id) })}>
                      <AppIcon name="close" size={17} />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <p className={item.options.some((option) => option.correct) ? 'adm-hint' : 'adm-hint is-needed'}>
              {item.options.some((option) => option.correct) ? 'Click a letter to change the right answer.' : 'Click the letter of the right answer.'}
              {item.options.length < 6 ? (
                <button
                  type="button"
                  onClick={() => {
                    edit(index, { options: [...item.options, { id: newId(), label: '', correct: false }] });
                    focusLast('.adm-options input', index);
                  }}
                >
                  Add an answer
                </button>
              ) : null}
            </p>
            <TextArea
              label="Why it is right"
              isOptional
              description="Learners read this once they have passed."
              rows={2}
              width="100%"
              value={item.explanation ?? ''}
              onChange={(explanation) => edit(index, { explanation })}
            />
          </li>
        ))}
      </ol>
      <Button
        label="Add question"
        variant="secondary"
        size="md"
        onClick={() => {
          onChange([...questions, emptyQuestion()]);
          void requestAnimationFrame(() => list.current?.lastElementChild?.querySelector('textarea')?.focus());
        }}
      />
    </div>
  );
}
