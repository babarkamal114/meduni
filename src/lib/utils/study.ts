const DAY = 86_400_000;

/** The calendar day in the UK, as 2026-12-30. */
export const ukDay = (date: Date): string => date.toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

export interface StudySummary {
  /** Things finished on each day. */
  counts: Map<string, number>;
  /** Noon today, so stepping by whole days never slips over a clock change. */
  today: Date;
  /** Days since Monday. */
  weekday: number;
  /** Things finished since Monday. */
  thisWeek: number;
  /** Days in a row with something finished, up to today or yesterday. */
  run: number;
}

export function studySummary(times: string[], now = new Date()): StudySummary {
  const counts = new Map<string, number>();
  times.forEach((time) => {
    const key = ukDay(new Date(time));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });
  const today = new Date(`${ukDay(now)}T12:00:00Z`);
  const weekday = (today.getUTCDay() + 6) % 7;
  const on = (back: number): number => counts.get(ukDay(new Date(today.getTime() - back * DAY))) ?? 0;

  let thisWeek = 0;
  for (let back = 0; back <= weekday; back += 1) thisWeek += on(back);
  // A run is not lost until today is over.
  const from = on(0) ? 0 : 1;
  let run = 0;
  while (on(from + run)) run += 1;
  return { counts, today, weekday, thisWeek, run };
}
