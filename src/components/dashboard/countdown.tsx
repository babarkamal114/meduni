'use client';

import { useEffect, useState } from 'react';
import { sessionMinutes } from '@/lib/utils/formatDuration';

const MINUTE = 60_000;

/** Doors open 15 minutes before the start and stay open half an hour past the end, as the server enforces. */
export function useSessionClock(scheduledAt: string | null, duration?: string): { label: string; open: boolean } | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = (): void => setNow(Date.now());
    tick();
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, []);

  if (now === null) return null;
  if (!scheduledAt) return { label: 'Date to be confirmed', open: true };
  const length = (sessionMinutes(duration) + 30) * MINUTE;
  const wait = new Date(scheduledAt).getTime() - now;
  const open = wait <= 15 * MINUTE && wait >= -length;
  if (wait < -length) return { label: 'This session has finished', open };
  if (wait <= 0) return { label: 'On now', open };

  const days = Math.floor(wait / (1440 * MINUTE));
  const hours = Math.floor((wait % (1440 * MINUTE)) / (60 * MINUTE));
  const minutes = Math.max(1, Math.floor((wait % (60 * MINUTE)) / MINUTE));
  const unit = (value: number, name: string): string => `${value} ${name}${value === 1 ? '' : 's'}`;
  const parts = days > 0 ? [unit(days, 'day'), hours ? unit(hours, 'hour') : ''] : [hours ? unit(hours, 'hour') : '', unit(minutes, 'minute')];
  return { label: `Starts in ${parts.filter(Boolean).join(' ')}`, open };
}

export function Countdown({ scheduledAt, duration }: { scheduledAt: string | null; duration?: string }): React.ReactElement {
  const clock = useSessionClock(scheduledAt, duration);
  return <span className="app-countdown">{clock?.label ?? '\u00a0'}</span>;
}
