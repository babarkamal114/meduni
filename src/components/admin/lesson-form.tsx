'use client';

import { useState } from 'react';
import Link from 'next/link';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextInput } from '@astryxdesign/core/TextInput';
import { saveLesson } from '@/app/admin/learning/actions';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { readingMinutes } from '@/lib/content/document';
import type { LessonItem } from '@/lib/data/learning';
import type { LessonInput } from '@/lib/validations/admin';
import { emptyQuestion, QuizBuilder, toEditable, toSaved } from './quiz-builder';
import { RichEditor } from './rich-editor';
import { SaveBar } from './save-bar';
import { useEditor } from './use-editor';
import { VideoField } from './video-field';

export type LessonKind = 'video' | 'reading' | 'quiz';

const KINDS: { id: LessonKind; icon: AppIconName; name: string; hint: string }[] = [
  { id: 'video', icon: 'video', name: 'Video', hint: 'A video with notes under it' },
  { id: 'reading', icon: 'learning', name: 'Reading', hint: 'Text, pictures and tables' },
  { id: 'quiz', icon: 'quiz', name: 'Quiz', hint: 'Must be passed to carry on' },
];

const minutesIn = (duration?: string): number | null => {
  const found = duration?.match(/^(\d+(?:\.\d+)?)\s*(h?)/i);
  return found ? Math.max(1, Math.round(Number(found[1]) * (found[2] ? 60 : 1))) : null;
};

/** Our own estimate of the length: a minute a question, or reading time plus the video. */
const estimate = (isQuiz: boolean, body: string, videoMinutes: number | null, questions: number): number | null =>
  isQuiz ? Math.max(1, questions) : (readingMinutes(body) ?? 0) + (videoMinutes ?? 0) || null;

/** One blank question to start a new quiz with. */
const FIRST = { ...emptyQuestion(), id: 'first', options: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: '', correct: false })) };

interface LessonFormProps {
  moduleId: string;
  lesson?: LessonItem;
  startAs?: LessonKind;
  isLive?: boolean;
  passPercent: number;
  children?: React.ReactNode;
}

export function LessonForm({ moduleId, lesson, startAs = 'video', isLive = false, passPercent, children }: LessonFormProps): React.ReactElement {
  const [kind, setKind] = useState<LessonKind>(() => (lesson ? (lesson.lessonType === 'quiz' ? 'quiz' : lesson.videoUrl ? 'video' : 'reading') : startAs));
  const saved = minutesIn(lesson?.duration);
  const savedGuess = lesson ? estimate(lesson.lessonType === 'quiz', lesson.body, minutesIn(lesson.videoDuration), lesson.questions?.length ?? 0) : null;
  const editor = useEditor<LessonInput>({
    initial: {
      title: lesson?.title ?? '',
      isQuiz: kind === 'quiz',
      // A length we worked out ourselves is left empty, so it keeps up with later edits.
      minutes: saved === savedGuess ? null : saved,
      body: lesson?.body ?? '',
      videoUrl: lesson?.videoUrl ?? '',
      videoMinutes: minutesIn(lesson?.videoDuration),
      questions: toEditable(lesson?.questions),
    },
    save: (values) => saveLesson(moduleId, lesson?.id ?? null, {
        ...values,
        minutes: values.minutes ?? guess,
        questions: values.isQuiz ? toSaved(values.questions as ReturnType<typeof toEditable>) : [],
      }),
    createdHref: lesson ? undefined : (id) => `/admin/learning/modules/${moduleId}/lessons/${id}/edit`,
  });
  const { values, set, status } = editor;
  const questions = values.questions as ReturnType<typeof toEditable>;

  const change = (next: LessonKind): void => {
    const loses = kind === 'quiz' && toSaved(questions).length ? 'its questions' : kind === 'video' && values.videoUrl ? 'its video' : null;
    if (next === kind || (loses && !window.confirm(`This lesson loses ${loses} when you save. Carry on?`))) return;
    setKind(next);
    set({ isQuiz: next === 'quiz', ...(next !== 'video' && { videoUrl: '', videoMinutes: null }) });
  };

  const guess = estimate(kind === 'quiz', values.body, values.videoMinutes, questions.length);

  return (
    <>
      <div className="adm-editor">
        <form
          className="adm-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void editor.submit();
          }}
        >
          <section>
            <div className="kinds" role="radiogroup" aria-label="Kind of lesson">
              {KINDS.map((item) => (
                <button key={item.id} type="button" role="radio" aria-checked={kind === item.id} onClick={() => change(item.id)}>
                  <AppIcon name={item.icon} size={26} />
                  <span>
                    <strong>{item.name}</strong>
                    {item.hint}
                  </span>
                </button>
              ))}
            </div>
            <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
          </section>

          {kind === 'video' ? (
            <section>
              <h2>Video</h2>
              <VideoField
                value={values.videoUrl}
                error={status('videoUrl')?.message}
                onChange={(videoUrl) => set({ videoUrl, ...(!videoUrl && { videoMinutes: null }) })}
                onLength={(videoMinutes) => {
                  // Only for a video chosen just now, so opening a lesson never counts as a change.
                  if (!values.videoMinutes && values.videoUrl !== (lesson?.videoUrl ?? '')) set({ videoMinutes });
                }}
              />
            </section>
          ) : null}

          <section>
            {kind === 'quiz' ? (
              <>
                <RichEditor key="quiz" size="short" label="Introduction" placeholder="Optional. Shown above the first question." value={values.body} onChange={(body) => set({ body })} />
                <div>
                  <h2>Questions</h2>
                  <p className="adm-hint-line">
                    Learners need {passPercent}% to pass. <Link href={`/admin/learning/modules/${moduleId}/edit`}>Change the pass mark</Link>
                  </p>
                </div>
                <QuizBuilder questions={questions.length || lesson ? questions : [FIRST]} onChange={(next) => set({ questions: next })} />
              </>
            ) : (
              <RichEditor key="text" label={kind === 'video' ? 'Notes to go with the video' : 'Lesson'} value={values.body} onChange={(body) => set({ body })} />
            )}
            {status('body') ? <p className="adm-problem">{status('body')?.message}</p> : null}
          </section>

          <section>
            <NumberInput
              label="How long it takes"
              description={values.minutes === null && guess ? `Leave empty to use our estimate of ${guess} min` : 'In minutes, including any video'}
              units="min"
              min={1}
              isIntegerOnly
              hasClear
              width="280px"
              value={values.minutes}
              onChange={(minutes: number | null) => set({ minutes })}
              status={status('minutes')}
            />
          </section>
        </form>
        <aside>{children}</aside>
      </div>
      <SaveBar
        editor={editor}
        isLive={isLive}
        also={lesson ? undefined : { label: 'Save and add another', onClick: () => void editor.submit((id) => `/admin/learning/modules/${moduleId}/lessons/new?type=${kind}&after=${id}`) }}
      />
    </>
  );
}
