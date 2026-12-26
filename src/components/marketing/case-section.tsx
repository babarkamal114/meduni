'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LinkButton } from './link-button';
import { Specimen } from './specimen/specimen';

const OPTIONS = [
  {
    id: 'neuritis',
    label: 'Vestibular neuritis',
    feedback:
      'It can look very similar at first. But it is a peripheral cause, so you can only settle on it once a central one has been excluded.',
  },
  {
    id: 'bppv',
    label: 'Benign paroxysmal positional vertigo',
    feedback:
      'BPPV gives short spells set off by moving the head. An acute picture with vomiting and an unsteady gait is a poor fit.',
  },
  {
    id: 'stroke',
    label: 'Posterior circulation stroke',
    feedback:
      'Yes. Acute vertigo with an unsteady gait at 65 needs a central cause excluded first, because the treatment is time-critical. Inner ear causes come after that.',
  },
  {
    id: 'labyrinthitis',
    label: 'Labyrinthitis',
    feedback:
      'Labyrinthitis usually brings hearing loss along with the vertigo, and none is mentioned here. It is also not the diagnosis that would do most harm if missed.',
  },
] as const;

const ANSWER = 'stroke';

interface CaseSectionProps {
  linkHref?: string;
  linkLabel?: string;
}

export function CaseSection({
  linkHref = '/how-we-teach',
  linkLabel = 'See the rest of the session',
}: CaseSectionProps): React.ReactElement {
  const [choice, setChoice] = useState<string | null>(null);
  const [slice, setSlice] = useState(0.16);
  const picked = OPTIONS.find((option) => option.id === choice);
  const correct = choice === ANSWER;

  return (
    <section className="mu-section mu-case">
      <div className="mu-case-copy">
        <h2>Try a case from the vertigo session</h2>
        <p className="mu-case-stem">
          A 65-year-old presents with acute vertigo, vomiting and gait unsteadiness. Which diagnosis must be excluded
          first?
        </p>
        <div className="mu-options" role="group" aria-label="Possible diagnoses">
          {OPTIONS.map((option) => {
            const state = choice !== option.id ? '' : option.id === ANSWER ? 'is-right' : 'is-wrong';
            return (
              <button
                key={option.id}
                type="button"
                className={state}
                aria-pressed={choice === option.id}
                onClick={() => {
                  setChoice(option.id);
                  setSlice(option.id === ANSWER ? 1 : 0.45);
                }}
              >
                {option.label}
                {state ? (
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d={state === 'is-right' ? 'M4 10.5l4 4 8-9' : 'M5 5l10 10M15 5L5 15'} />
                  </svg>
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="mu-feedback" aria-live="polite">
          {picked ? (
            <>
              <p>{picked.feedback}</p>
              {correct ? <LinkButton href={linkHref} label={linkLabel} variant="secondary" size="md" /> : <p>Try another answer.</p>}
            </>
          ) : (
            <p>Pick an answer to see the reasoning. This is exam practice, not clinical advice.</p>
          )}
        </div>
      </div>
      <figure className="mu-case-model">
        <Specimen id="ear" slice={slice} onSliceChange={setSlice} />
        <figcaption>
          The inner ear. Three canals sense rotation, and the cochlea handles hearing. <Link href="/anatomy">Explore the model</Link>
        </figcaption>
      </figure>
    </section>
  );
}
