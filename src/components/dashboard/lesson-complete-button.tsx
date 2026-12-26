'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { finishLesson, type LessonProgress } from '@/app/dashboard/learning/actions';
import { LinkButton } from '@/components/marketing/link-button';
import { AppIcon } from './app-icon';

interface NextStep {
  title: string;
  href: string;
  isQuiz: boolean;
}

/** The moment after a lesson or quiz is finished: what opened, and where to go. */
export function Unlocked({ progress, next, courseHref }: { progress: LessonProgress; next: NextStep | null; courseHref: string }): React.ReactElement {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);
  const title = progress.courseDone ? 'Course finished' : progress.moduleDone ? 'Module finished' : 'Lesson finished';
  return (
    <div className="unlocked" ref={box} tabIndex={-1} role="status">
      <span className="unlocked-lock" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" className="app-icon">
          <path className="unlocked-shackle" d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
          <path d="M6 11h12v9H6zM12 14.5v2" />
        </svg>
      </span>
      <div>
        <h2>{title}</h2>
        <p>{next && !progress.courseDone ? `“${next.title}” is now open.` : 'You have finished every lesson here.'}</p>
      </div>
      <div className="mu-actions">
        {next && !progress.courseDone ? <LinkButton href={next.href} label={next.isQuiz ? 'Take the quiz' : 'Start next lesson'} /> : <LinkButton href={courseHref} label="Back to the course" />}
        {progress.certificate ? (
          <a className="app-textlink" href={progress.certificate}>
            See your certificate
          </a>
        ) : null}
      </div>
    </div>
  );
}

interface LessonCompleteButtonProps {
  lessonId: string;
  completed: boolean;
  next: NextStep | null;
  courseHref: string;
}

/** Finishes the lesson, then shows what it unlocked. */
export function LessonCompleteButton({ lessonId, completed, next, courseHref }: LessonCompleteButtonProps): React.ReactElement {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [progress, setProgress] = useState<LessonProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [watched, setWatched] = useState(false);

  useEffect(() => {
    const onEnd = (): void => setWatched(true);
    window.addEventListener('meduni:watched', onEnd);
    return () => window.removeEventListener('meduni:watched', onEnd);
  }, []);

  if (progress) return <Unlocked progress={progress} next={next} courseHref={courseHref} />;
  if (completed) return <LinkButton href={next?.href ?? courseHref} label={next ? (next.isQuiz ? 'Go to the quiz' : 'Next lesson') : 'Back to the course'} />;
  return (
    <div className={`lesson-finish ${watched ? 'is-ready' : ''}`}>
      <Button
        label="Mark as finished"
        variant="primary"
        size="lg"
        isLoading={isPending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await finishLesson(lessonId).catch((): LessonProgress => ({ error: 'That could not be saved. Check your connection and try again.' }));
            if (result.error) return setError(result.error);
            setProgress(result);
            router.refresh();
          })
        }
      />
      {error ? (
        <p role="alert" className="app-notice is-error">
          {error}
        </p>
      ) : (
        <p className="app-meta">{watched ? 'That is the end of the video. Mark it as finished to carry on.' : next ? `This opens “${next.title}”.` : 'This is the last lesson.'}</p>
      )}
    </div>
  );
}
