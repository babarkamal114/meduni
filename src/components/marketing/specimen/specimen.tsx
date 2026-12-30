'use client';

import { useEffect, useRef, useState } from 'react';
import type { SpecimenEngine } from './engine';
import { SPECIMENS, type SpecimenId } from './specimens';
import { useReducedMotion } from './use-reduced-motion';

const PLATES: Record<SpecimenId, string> = {
  heart: '/images/plates/heart.svg',
  ear: '/images/plates/inner-ear.svg',
  lungs: '/images/plates/lungs.svg',
  eye: '/images/plates/eye.svg',
};

interface SpecimenProps {
  id: SpecimenId;
  /** 0 = contour lines only, 1 = fully solid. */
  slice: number;
  onSliceChange?: (value: number) => void;
  playing?: boolean;
  /** Label to point at, or 'all'. */
  activeLabel?: string | null;
  onLabelSelect?: (id: string) => void;
  showLabels?: boolean;
  /** Play the lines-to-solid opening once the model has loaded. */
  intro?: boolean;
  className?: string;
}

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * Interactive 3D model. three.js and the model file load only in the browser,
 * once the model is near the screen. The matching SVG plate stands in until
 * then, and stays if WebGL is not available.
 */
export function Specimen({
  id,
  slice,
  onSliceChange,
  playing = true,
  activeLabel,
  onLabelSelect,
  showLabels = false,
  intro = false,
  className = '',
}: SpecimenProps): React.ReactElement {
  const spec = SPECIMENS[id];
  const reducedMotion = useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLDivElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const engine = useRef<SpecimenEngine | null>(null);
  const range = useRef({ top: 0, bottom: 1 });
  const [near, setNear] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const latest = useRef({ slice, playing });
  const running = playing && !reducedMotion;
  latest.current = { slice, playing: running };

  useEffect(() => {
    if (!stage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !canvas.current) return;
    let cancelled = false;
    let introFrame = 0;
    setState('loading');

    import('./engine')
      .then(({ createSpecimenEngine }) => {
        if (cancelled || !canvas.current) return;
        const playIntro = intro && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const created = createSpecimenEngine(canvas.current, {
          id,
          slice: playIntro ? 0 : latest.current.slice,
          playing: latest.current.playing,
          decorative: !showLabels,
          onError: () => setState('unavailable'),
          onReady: () => {
            setState('ready');
            if (!playIntro) return;
            const start = performance.now() + 500;
            const step = (now: number): void => {
              const t = clamp((now - start) / 2200);
              const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
              created.setSlice(eased * latest.current.slice);
              if (t < 1) introFrame = requestAnimationFrame(step);
            };
            introFrame = requestAnimationFrame(step);
          },
          onFrame: (points, sliceY, extent) => {
            range.current = extent;
            if (handle.current) handle.current.style.transform = `translateY(${sliceY}px)`;
            for (const point of points) {
              const pin = pins.current.get(point.label.id);
              if (pin) pin.style.transform = `translate(${point.x}px, ${point.y}px)`;
            }
          },
        });
        engine.current = created;
      })
      .catch(() => setState('unavailable'));

    return () => {
      cancelled = true;
      cancelAnimationFrame(introFrame);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [near, id, intro, showLabels]);

  useEffect(() => engine.current?.setSlice(slice), [slice]);
  useEffect(() => engine.current?.setPlaying(running), [running]);
  // The slice line and pins mount after the first frame, so position them.
  useEffect(() => engine.current?.redraw(), [state, id, showLabels]);

  const drag = useRef<{ x: number } | null>(null);
  const grab = useRef<{ y: number; slice: number } | null>(null);

  const onKeyDown = (event: React.KeyboardEvent): void => {
    const step = event.shiftKey ? 0.1 : 0.03;
    const next: Record<string, number> = {
      ArrowUp: slice + step,
      ArrowRight: slice + step,
      ArrowDown: slice - step,
      ArrowLeft: slice - step,
      Home: 0,
      End: 1,
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    onSliceChange?.(clamp(next[event.key]));
  };

  return (
    <div ref={stage} className={`mu-specimen is-${state} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="mu-specimen-plate" src={PLATES[id]} alt="" width={373} height={480} {...(intro ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} />
      <canvas
        key={id}
        ref={canvas}
        role="img"
        aria-label={`3D model of the ${spec.name.toLowerCase()}, part line drawing and part solid`}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          engine.current?.rotateBy((event.clientX - drag.current.x) * 0.009);
          drag.current.x = event.clientX;
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      />
      {showLabels && state === 'ready'
        ? spec.labels.map((label, index) => (
            <button
              key={label.id}
              type="button"
              ref={(node) => {
                if (node) pins.current.set(label.id, node);
                else pins.current.delete(label.id);
              }}
              className={`mu-pin ${activeLabel === label.id ? 'is-active' : ''}`}
              aria-label={label.name}
              aria-pressed={activeLabel === label.id}
              onClick={() => onLabelSelect?.(label.id)}
            >
              <span>{index + 1}</span>
            </button>
          ))
        : null}
      {onSliceChange && state === 'ready' ? (
        <div ref={handle} className="mu-slice">
          <div
            role="slider"
            tabIndex={0}
            className="mu-slice-grip"
            aria-label="Slice level"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(slice * 100)}
            aria-valuetext={`${Math.round(slice * 100)}% solid`}
            onKeyDown={onKeyDown}
            onPointerDown={(event) => {
              grab.current = { y: event.clientY, slice };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (!grab.current) return;
              const { top, bottom } = range.current;
              onSliceChange(clamp(grab.current.slice - (event.clientY - grab.current.y) / Math.max(bottom - top, 1)));
            }}
            onPointerUp={() => (grab.current = null)}
            onPointerCancel={() => (grab.current = null)}
          >
            <svg viewBox="0 0 28 28" aria-hidden="true">
              <path d="M9 11.5 14 6.5l5 5M9 16.5l5 5 5-5" />
            </svg>
          </div>
        </div>
      ) : null}
    </div>
  );
}
