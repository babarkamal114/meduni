'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { LinkButton } from '@/components/marketing/link-button';
import { siteConfig } from '@/config/site';
import { AppIcon } from './app-icon';
import type { Cover } from './use-quiz-guard';

const COVERS: Record<NonNullable<Cover>, { title: string; text: string; action?: string }> = {
  away: { title: 'Questions hidden', text: 'Come back to this window to see them.' },
  checking: { title: 'One moment', text: 'Checking your quiz.' },
  capture: { title: 'No screenshots, please', text: 'The questions are hidden while those keys are used.', action: 'Carry on' },
  warning: {
    title: 'You left the quiz',
    text: 'This is your only warning. If you go to another tab or app again, this quiz locks for 24 hours. Your answers are still here.',
    action: 'I understand, carry on',
  },
};

/** Stands in for the questions while they should not be seen. */
export function QuizCover({ cover, onDone }: { cover: NonNullable<Cover>; onDone: () => void }): React.ReactElement {
  const { title, text, action } = COVERS[cover];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (action) heading.current?.focus();
  }, [action]);
  return (
    <div className={`quiz-cover ${cover === 'warning' ? 'is-warning' : ''}`} role={action ? 'alert' : undefined}>
      <AppIcon name="lock" size={40} />
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      <p>{text}</p>
      {action ? <Button label={action} variant="primary" size="lg" onClick={onDone} /> : null}
    </div>
  );
}

const opensAt = (until: string): string =>
  new Date(until).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** What a learner sees until the 24 hours are up. */
export function QuizLocked({ title, until, reviewHref }: { title: string; until: string; reviewHref?: string }): React.ReactElement {
  return (
    <section className="app-quiz">
      <div className="quiz-cover is-warning">
        <AppIcon name="lock" size={40} />
        <h1>This quiz is locked</h1>
        <p>
          You left “{title}” twice while answering it. It opens again on <strong>{opensAt(until)}, UK time</strong>.
        </p>
        <p>
          Was it a mistake, such as a phone call? Email <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a> and we can open it sooner.
        </p>
        {reviewHref ? <LinkButton href={reviewHref} label="Go over the lessons" variant="secondary" /> : null}
      </div>
    </section>
  );
}

/** Told before the first question, so the rules never come as a surprise. */
export function QuizRules({ isWarned }: { isWarned: boolean }): React.ReactElement {
  return (
    <div className="quiz-rules">
      <h2>Before you start</h2>
      <ul>
        <li>{isWarned ? 'You have already had your warning. Leave this tab once more and the quiz locks for 24 hours.' : 'Stay on this tab. You get one warning. Leave a second time and the quiz locks for 24 hours.'}</li>
        <li>On a phone, taking a call or opening another app counts as leaving.</li>
        <li>Copying, printing and screenshots are not allowed.</li>
      </ul>
    </div>
  );
}
