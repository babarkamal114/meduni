'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export interface PulseStep {
  id: string;
  title: string;
  href: string;
  done: boolean;
  locked: boolean;
  /** The lesson that has to be finished first. */
  after?: string;
}

interface PulseTrackProps {
  /** Lessons grouped by module. A gap in the trace marks each new module. */
  groups: { title: string; steps: PulseStep[] }[];
  currentId?: string;
  /** Draws this lesson's beat in, for the moment it is finished. */
  justDone?: string;
  /** What to say under the trace until a lesson is pointed at. */
  caption?: string;
}

const BEAT = 'M0 30H30l6-5 6 5h6l4 5 7-31 7 38 5-12h6l6-6 6 6H100';
const FLAT = 'M0 30H100';

/** Course progress as a heart trace. Every finished lesson is a beat, and the line stays flat until then. */
export function PulseTrack({ groups, currentId, justDone, caption }: PulseTrackProps): React.ReactElement {
  const steps = groups.flatMap((group) => group.steps);
  const next = steps.find((step) => !step.done && !step.locked);
  const resting = steps.find((step) => step.id === currentId) ?? next;
  const [shown, setShown] = useState<PulseStep | undefined>(resting);
  const [refused, setRefused] = useState<string | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const done = steps.filter((step) => step.done).length;
  const focusId = resting?.id;

  // On a long course, bring the learner's place into view without moving the page.
  useEffect(() => {
    const box = strip.current;
    const target = box?.querySelector<HTMLElement>('[data-here]');
    if (box && target) box.scrollLeft = target.offsetLeft - box.clientWidth / 2;
  }, [focusId]);

  const say = (step: PulseStep | undefined): string => {
    if (!step) return done === steps.length && done > 0 ? 'Every lesson finished' : '';
    if (step.done) return `${step.title}. Finished`;
    if (step.locked) return `${step.title}. Locked until you finish ${step.after ? `“${step.after}”` : 'the one before'}`;
    return `${step.title}. Ready to start`;
  };

  return (
    <div className="pulse">
      <div className="pulse-strip" ref={strip} onMouseLeave={() => setShown(resting)}>
        {groups.map((group, position) => (
          <ol key={position} aria-label={group.title} style={{ flexGrow: group.steps.length, minWidth: `calc(${group.steps.length} * var(--beat))` }}>
            {group.steps.map((step) => {
              const state = step.done ? 'is-done' : step.locked ? 'is-locked' : 'is-open';
              const shared = {
                className: `pulse-step ${state} ${step.id === justDone ? 'is-new' : ''} ${refused === step.id ? 'is-refused' : ''}`,
                onMouseEnter: () => setShown(step),
                onFocus: () => setShown(step),
                'data-here': step.id === focusId ? '' : undefined,
              };
              const trace = (
                <>
                  <svg viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true">
                    <path d={step.done ? BEAT : FLAT} pathLength={1} />
                  </svg>
                  <span className="mu-visually-hidden">{say(step)}</span>
                  {step.id === currentId ? <i aria-hidden="true" /> : null}
                </>
              );
              return (
                <li key={step.id}>
                  {step.locked ? (
                    <button
                      type="button"
                      {...shared}
                      onClick={() => {
                        setShown(step);
                        setRefused(step.id);
                      }}
                      onAnimationEnd={() => setRefused(null)}
                    >
                      {trace}
                    </button>
                  ) : (
                    <Link href={step.href} {...shared} aria-current={step.id === currentId ? 'page' : undefined}>
                      {trace}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        ))}
      </div>
      <p className="pulse-caption">
        <span aria-hidden={caption && shown?.id === resting?.id ? undefined : true}>{caption && shown?.id === resting?.id ? caption : say(shown)}</span>
        <span>
          {done} of {steps.length} finished
        </span>
      </p>
    </div>
  );
}
