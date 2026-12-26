'use client';

import { Specimen } from '@/components/marketing/specimen/specimen';

/** The heart from the home page, solid up to the share of lessons finished. */
export function HeartProgress({ percent, done, total }: { percent: number; done: number; total: number }): React.ReactElement {
  return (
    <figure className="app-heart">
      <Specimen id="heart" slice={percent} intro />
      <figcaption>
        {total === 0 ? 'The heart fills in as you learn.' : `${done} of ${total} lessons. The heart fills in as you go.`}
      </figcaption>
    </figure>
  );
}
