'use client';

import { useEffect, useRef, useState } from 'react';

/** Hairline icons drawn for MedUni on a 64-unit grid. */
const ICONS = {
  // The logo's microphone, live
  microphone: [
    'M24 15a8 8 0 0 1 16 0v16a8 8 0 0 1-16 0z',
    'M24 25c5-3 11-3 16 0',
    'M18 24v7a14 14 0 0 0 28 0v-7',
    'M32 45v9M22 54h20',
    'M10 20v10M54 20v10',
  ],
  // Notes with a trace across them
  case: ['M14 8h26l10 10v38H14z', 'M40 8v10h10', 'M14 36h9l3-7 5 15 4-11 2 3h13', 'M21 20h12M21 26h7M21 50h16'],
  // Station clock and mark sheet
  station: ['M40 8a14 14 0 1 0 .01 0z', 'M40 14v8l5 4', 'M22 22H10v34h34V38', 'M16 32l2 2 4-5M16 42l2 2 4-5M28 44h10M28 50h10'],
  // Replay
  replay: ['M13 24a21 21 0 1 1-2 9', 'M12 12v13h13', 'M27 24v17l14-8.5z'],
  // Printed notes
  notes: ['M18 14V8h34v40h-6', 'M12 14h34v42H12z', 'M19 24h20M19 31h20M19 38h20M19 45h11'],
  // Certificate and rosette
  certificate: ['M34 44H8V10h48v34h-4', 'M16 19h26M16 26h18', 'M43 32a7 7 0 1 0 .01 0z', 'M38 44l-3 13 8-4 8 4-3-13'],
  // Cohort
  group: [
    'M32 12a7 7 0 1 0 .01 0z',
    'M18 48c0-10 6-16 14-16s14 6 14 16',
    'M13 20a5 5 0 1 0 .01 0zM51 20a5 5 0 1 0 .01 0z',
    'M4 46c0-8 4-12 9-12 2 0 4 .6 5.5 2M60 46c0-8-4-12-9-12-2 0-4 .6-5.5 2',
    'M4 54h56',
  ],
  calendar: ['M10 14h44v42H10z', 'M10 25h44M21 8v11M43 8v11', 'M24 40l6 6 11-13'],
  ticket: ['M8 20h48v8a5 5 0 0 0 0 10v8H8v-8a5 5 0 0 0 0-10z', 'M40 20v4M40 29v4M40 38v4', 'M17 29h14M17 36h9'],
  stethoscope: [
    'M16 8h-5v15a12 12 0 0 0 24 0V8h-5',
    'M23 35v6a13 13 0 0 0 26 0v-7',
    'M49 22a6 6 0 1 0 .01 0z',
    'M49 26a2 2 0 1 0 .01 0z',
  ],
} as const;

export type LineIconName = keyof typeof ICONS;

/** Draws itself once when it scrolls into view. Fully drawn without JavaScript or with reduced motion. */
export function LineIcon({ name, className = '' }: { name: LineIconName; className?: string }): React.ReactElement {
  const ref = useRef<SVGSVGElement>(null);
  const [phase, setPhase] = useState<'still' | 'waiting' | 'drawing'>('still');

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (node.getBoundingClientRect().top < window.innerHeight) return;
    setPhase('waiting');
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPhase('drawing');
        observer.disconnect();
      },
      { rootMargin: '0px 0px -12% 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <svg ref={ref} viewBox="0 0 64 64" className={`mu-icon is-${phase} ${className}`} aria-hidden="true">
      {ICONS[name].map((d, index) => (
        <path key={d} d={d} pathLength={1} style={{ animationDelay: `${index * 0.14}s` }} />
      ))}
    </svg>
  );
}
