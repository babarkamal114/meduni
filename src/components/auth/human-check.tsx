'use client';

import { useEffect, useRef } from 'react';

interface Turnstile {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

/** Cloudflare Turnstile. Shows nothing until a site key is set. A new `round` asks again, because each answer works once. */
export function HumanCheck({ round, onToken }: { round: number; onToken: (token: string) => void }): React.ReactElement | null {
  const box = useRef<HTMLDivElement>(null);
  const report = useRef(onToken);
  report.current = onToken;

  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | undefined;
    const draw = (): void => {
      if (!box.current || !window.turnstile || id) return;
      id = window.turnstile.render(box.current, {
        sitekey: SITE_KEY,
        theme: 'light',
        callback: (token: string) => report.current(token),
        'expired-callback': () => report.current(''),
      });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    if (!script) {
      script = document.createElement('script');
      script.src = SCRIPT;
      script.async = true;
      document.head.append(script);
    }
    script.addEventListener('load', draw);
    draw();
    return () => {
      script.removeEventListener('load', draw);
      if (id) window.turnstile?.remove(id);
    };
  }, [round]);

  return SITE_KEY ? <div ref={box} /> : null;
}
