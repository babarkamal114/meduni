const ZONE = 'Europe/London';

const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** An instant as the clock in the UK shows it: 2026-06-01T18:00. */
export function isoToUkLocal(iso: string): string {
  const get = Object.fromEntries(parts.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${get.year}-${get.month}-${get.day}T${get.hour}:${get.minute}`;
}

/** A UK clock time as an instant, summer time included. */
export function ukLocalToIso(local: string): string {
  const asUtc = new Date(`${local.slice(0, 16)}:00Z`);
  const offset = new Date(`${isoToUkLocal(asUtc.toISOString())}:00Z`).getTime() - asUtc.getTime();
  const first = new Date(asUtc.getTime() - offset);
  // The offset can differ either side of a clock change, so check it once more.
  const drift = new Date(`${isoToUkLocal(first.toISOString())}:00Z`).getTime() - asUtc.getTime();
  return new Date(first.getTime() - drift).toISOString();
}

export function ukDate(iso: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }): string {
  return new Date(iso).toLocaleDateString('en-GB', { timeZone: ZONE, ...options });
}

export function ukDateTime(iso: string): string {
  return new Date(iso)
    .toLocaleString('en-GB', { timeZone: ZONE, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    .replace(/, (?=\d\d:)/, ' at ');
}
