'use client';

import { useId, useState } from 'react';
import { shorten } from '@/lib/utils/shorten';

/** A description cut short, with "Read more" to open the rest in place. */
export function ShortText({ text, about }: { text: string; about: string }): React.ReactElement {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const short = shorten(text);
  if (!short) return <p>{text}</p>;
  return (
    <p className="mu-short" id={id}>
      <span>{isOpen ? text.trim() : short}</span>{' '}
      <button type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? 'Show less' : 'Read more'}
        <span className="mu-visually-hidden"> about {about}</span>
      </button>
    </p>
  );
}
