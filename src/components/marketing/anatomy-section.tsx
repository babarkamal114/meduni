'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LinkButton } from './link-button';
import { Specimen } from './specimen/specimen';
import { SPECIMENS } from './specimen/specimens';

const PLATES = [
  { href: '/anatomy/heart', src: 'heart', name: 'Heart', text: 'Chambers, great vessels and coronary arteries' },
  { href: '/anatomy/inner-ear', src: 'inner-ear', name: 'Inner ear', text: 'The canals, the vestibule and the cochlea' },
  { href: '/anatomy/lungs', src: 'lungs', name: 'Lungs', text: 'Lobes, fissures and the bronchial tree' },
];

export function AnatomySection(): React.ReactElement {
  const [slice, setSlice] = useState(SPECIMENS.eye.opening ?? 0.75);

  return (
    <section className="mu-section mu-plates" id="anatomy">
      <div className="mu-plates-lead">
        <div>
          <h2>Know the structure first</h2>
          <p>Slice, turn and label four anatomical models. They are free to use, with no account needed.</p>
          <LinkButton href="/anatomy" label="Open the models" variant="secondary" />
        </div>
        <figure>
          <Specimen id="eye" slice={slice} onSliceChange={setSlice} />
          <figcaption>
            The eye. Move the line to cut higher or lower, and drag the model to turn it.{' '}
            <Link href="/anatomy/eye">Explore the eye</Link>
          </figcaption>
        </figure>
      </div>
      <ul>
        {PLATES.map((plate) => (
          <li key={plate.src}>
            <Link href={plate.href}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/images/plates/${plate.src}.svg`} alt="" loading="lazy" />
              <h3>{plate.name}</h3>
              <p>{plate.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
