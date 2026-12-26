'use client';

import { useEffect, useRef } from 'react';
import { useReducedMotion } from './specimen/use-reduced-motion';

const BEAT_SECONDS = 1.1; // keep equal to BEAT_SECONDS in specimen/engine.ts
const PIXELS_PER_SECOND = 110;

function lead(phase: number): number {
  const wave = (centre: number, width: number, height: number): number =>
    height * Math.exp(-(((phase - centre) / width) ** 2));
  return (
    wave(0.15, 0.03, 0.13) +
    wave(0.302, 0.009, -0.1) +
    wave(0.325, 0.011, 1) +
    wave(0.35, 0.011, -0.24) +
    wave(0.57, 0.052, 0.27)
  );
}

/** Lead II trace, on the same clock as the beating heart model. */
export function EcgStrip({ playing }: { playing: boolean }): React.ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  const running = playing && !useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    let frame = 0;
    let visible = true;

    const draw = (now: number): void => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, w, h);
      context.beginPath();
      for (let x = 0; x <= w; x += 1) {
        const seconds = now / 1000 - (w - x) / PIXELS_PER_SECOND;
        const phase = (((seconds / BEAT_SECONDS) % 1) + 1) % 1;
        const y = h * 0.74 - lead(phase) * h * 0.62;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.strokeStyle = '#0b7a71';
      context.lineWidth = 1.25;
      context.lineJoin = 'round';
      context.stroke();
      if (running && visible) frame = requestAnimationFrame(draw);
    };

    const start = (): void => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    observer.observe(canvas);
    const resize = new ResizeObserver(start);
    resize.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
    };
  }, [running]);

  return <canvas ref={ref} className="mu-ecg" aria-hidden="true" />;
}
