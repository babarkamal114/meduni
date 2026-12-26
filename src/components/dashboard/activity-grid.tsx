const WEEKS = 12;
const DAY = 86_400_000;

const dayKey = (date: Date): string => date.toLocaleDateString('en-CA', { timeZone: 'Europe/London' });

/** Twelve weeks of study, one square per day. */
export function ActivityGrid({ times }: { times: string[] }): React.ReactElement {
  const counts = new Map<string, number>();
  times.forEach((time) => {
    const key = dayKey(new Date(time));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  const today = new Date(`${dayKey(new Date())}T12:00:00Z`);
  const mondayOffset = (today.getUTCDay() + 6) % 7;
  const start = new Date(today.getTime() - (mondayOffset + (WEEKS - 1) * 7) * DAY);
  const days = Array.from({ length: WEEKS * 7 }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY);
    return { date, count: counts.get(dayKey(date)) ?? 0, future: date > today };
  });
  const active = days.filter((day) => day.count > 0).length;

  return (
    <figure className="app-grid">
      <div role="img" aria-label={`You studied on ${active} of the last ${WEEKS * 7 - (6 - mondayOffset)} days`}>
        {days.map(({ date, count, future }) => (
          <span
            key={date.toISOString()}
            data-level={future ? 'future' : Math.min(count, 3)}
            title={
              future
                ? undefined
                : `${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}: ${count === 0 ? 'nothing yet' : `${count} finished`}`
            }
          />
        ))}
      </div>
      <figcaption>
        {active === 0 ? 'Each lesson or quiz you finish fills in a day.' : `You studied on ${active} ${active === 1 ? 'day' : 'days'} in the last 12 weeks.`}
      </figcaption>
    </figure>
  );
}
