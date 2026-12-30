'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { QuizGuard } from '@/lib/data/quiz-guard';

/** Why the questions are covered. */
export type Cover = 'away' | 'capture' | 'checking' | 'warning' | null;

/** Flicking past another tab for less than this is not counted. */
const SLIP_MS = 1000;
const NOTE_MS = 3500;

interface QuizGuardOptions {
  quizId: string;
  /** Someone is answering, so leaving counts. */
  isAnswering: boolean;
  /** Questions are on screen, so copying is off. */
  isShown: boolean;
  onLock: (until: string) => void;
}

interface QuizGuardState {
  cover: Cover;
  note: string | null;
  uncover: () => void;
}

const isTyping = (target: EventTarget | null): boolean => target instanceof Element && Boolean(target.closest('input:not([type=radio]), textarea, [contenteditable]'));

/**
 * Covers the questions when the quiz is not in front, turns off copying, and reports leaving the tab.
 * A browser cannot stop a screenshot. This only makes one harder to take.
 */
export function useQuizGuard({ quizId, isAnswering, isShown, onLock }: QuizGuardOptions): QuizGuardState {
  const [cover, setCover] = useState<Cover>(null);
  const [note, setNote] = useState<string | null>(null);
  const now = useRef(cover);
  now.current = cover;
  const lock = useRef(onLock);
  lock.current = onLock;

  // Leaving the tab
  useEffect(() => {
    if (!isAnswering) return;
    let leftAt = 0;
    let leaveId = '';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let report: Promise<QuizGuard | null> | null = null;
    let isOver = false;

    const send = (): Promise<QuizGuard | null> =>
      fetch('/api/quiz/leave', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ quizId, leaveId }) })
        .then((response) => (response.ok ? (response.json() as Promise<QuizGuard>) : null))
        .catch(() => null);

    const settle = async (): Promise<void> => {
      setCover('checking');
      // A phone can freeze a hidden tab before the first report gets away, so try once more on return.
      const guard = (await (report ?? send())) ?? (await send());
      report = null;
      if (isOver) return;
      if (guard?.lockedUntil) return lock.current(guard.lockedUntil);
      setCover('warning');
    };

    const onVisibility = (): void => {
      clearTimeout(timer);
      if (document.hidden) {
        // They are reading the warning, not a question.
        if (now.current === 'warning' || now.current === 'checking') return;
        leftAt = Date.now();
        leaveId = `${leftAt}-${Math.random().toString(36).slice(2)}`;
        setCover((was) => was ?? 'away');
        timer = setTimeout(() => (report ??= send()), SLIP_MS);
      } else if (leftAt) {
        const wasSlip = !report && Date.now() - leftAt < SLIP_MS;
        leftAt = 0;
        if (wasSlip) setCover((was) => (was === 'away' ? null : was));
        else void settle();
      }
    };
    // Another window in front, such as a screenshot tool. The questions are covered, but it is not counted.
    const onBlur = (): void => setCover((was) => was ?? 'away');
    const onFocus = (): void => {
      if (!document.hidden && !leftAt) setCover((was) => (was === 'away' ? null : was));
    };
    // A refresh or a closed tab is not the same as going to look something up.
    const onPageHide = (): void => clearTimeout(timer);

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      isOver = true;
      clearTimeout(timer);
      setCover(null);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [isAnswering, quizId]);

  // Copying, printing and screenshots
  useEffect(() => {
    if (!isShown) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const say = (text: string): void => {
      setNote(text);
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), NOTE_MS);
    };
    const refuse = (event: Event): void => {
      if (isTyping(event.target)) return;
      event.preventDefault();
      if (event.type === 'copy' || event.type === 'cut') say('Copying is turned off in quizzes.');
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      const isCommand = event.metaKey || event.ctrlKey;
      // Mac and Windows screenshot shortcuts both start with these two keys, so cover the questions before the last one lands.
      if (event.key === 'PrintScreen' || (event.metaKey && event.shiftKey)) return setCover((was) => (was && was !== 'away' ? was : 'capture'));
      if (!isCommand || isTyping(event.target)) return;
      if (['c', 'x', 'a', 's', 'p', 'u'].includes(event.key.toLowerCase())) {
        event.preventDefault();
        say(event.key.toLowerCase() === 'p' ? 'Printing is turned off in quizzes.' : 'Copying is turned off in quizzes.');
      }
    };
    const onKeyUp = (event: KeyboardEvent): void => {
      if (event.key !== 'PrintScreen') return;
      setCover((was) => (was && was !== 'away' ? was : 'capture'));
      // Windows puts the picture on the clipboard, so write over it.
      void navigator.clipboard?.writeText('Screenshots are not allowed in MedUni quizzes.').catch(() => undefined);
    };
    const events = ['copy', 'cut', 'contextmenu', 'dragstart'];
    events.forEach((name) => document.addEventListener(name, refuse));
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      clearTimeout(timer);
      setNote(null);
      setCover((was) => (was === 'capture' ? null : was));
      events.forEach((name) => document.removeEventListener(name, refuse));
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isShown]);

  const uncover = useCallback(() => setCover(null), []);
  return { cover, note, uncover };
}
