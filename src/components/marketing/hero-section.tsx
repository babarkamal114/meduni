'use client';

import { useState } from 'react';
import { EcgStrip } from './ecg-strip';
import { LinkButton } from './link-button';
import { Specimen } from './specimen/specimen';

export function HeroSection(): React.ReactElement {
  const [slice, setSlice] = useState(0.47);
  const [playing, setPlaying] = useState(true);

  return (
    <section className="mu-hero">
      <div className="mu-hero-copy">
        <h1>From the textbook diagram to the real patient</h1>
        <p>
          Live clinical webinars for medical students, taught by UK-trained NHS consultants. Small groups, real cases,
          and a replay you can go back to before exams.
        </p>
        <div className="mu-actions">
          <LinkButton href="/webinars" label="Browse webinars" />
          <LinkButton href="/sign-up" label="Create a free account" variant="secondary" />
        </div>
      </div>
      <div className="mu-hero-model">
        <Specimen id="heart" slice={slice} onSliceChange={setSlice} playing={playing} intro />
        <div className="mu-hero-hint">
          <p>Move the line to slice the heart. Drag the model to turn it.</p>
          <button type="button" className="mu-pause" onClick={() => setPlaying(!playing)}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {playing ? <path d="M5.5 3v10M10.5 3v10" /> : <path d="M5 3l8 5-8 5z" />}
            </svg>
            {playing ? 'Pause motion' : 'Play motion'}
          </button>
        </div>
      </div>
      <div className="mu-hero-trace">
        <EcgStrip playing={playing} />
      </div>
    </section>
  );
}
