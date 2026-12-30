import { ukDay, type StudySummary } from '@/lib/utils/study';

const WEEKS = 12;
const DAY = 86_400_000;
const month = (date: Date): string => date.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });

/** Twelve weeks of study, one square per day. */
export function ActivityGrid({ study }: { study: StudySummary }): React.ReactElement {
  const { counts, today, weekday } = study;
  const start = new Date(today.getTime() - (weekday + (WEEKS - 1) * 7) * DAY);
  const days = Array.from({ length: WEEKS * 7 }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY);
    return { date, count: counts.get(ukDay(date)) ?? 0, future: date > today };
  });
  const active = days.filter((day) => day.count > 0).length;

  // Name a month over the first week that starts in it, unless the next name would sit on top of it.
  const mondays = Array.from({ length: WEEKS }, (_, week) => days[week * 7].date);
  const starts = mondays.map((date, week) => week === 0 || month(date) !== month(mondays[week - 1]));
  const names = mondays.map((date, week) => (starts[week] && !starts[week + 1] ? month(date) : ''));

  return (
    <figure className="app-grid">
      <div className="app-grid-months" aria-hidden="true">
        {names.map((name, week) => (
          <span key={mondays[week].toISOString()}>{name}</span>
        ))}
      </div>
      <div className="app-grid-days" aria-hidden="true">
        {['Mon', '', 'Wed', '', 'Fri', '', ''].map((name, index) => (
          <span key={index}>{name}</span>
        ))}
      </div>
      <div className="app-grid-squares" role="img" aria-label={`You studied on ${active} of the last ${WEEKS * 7 - (6 - weekday)} days`}>
        {days.map(({ date, count, future }) => (
          <span
            key={date.toISOString()}
            data-level={future ? 'future' : Math.min(count, 3)}
            title={
              future
                ? undefined
                : `${date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}: ${count === 0 ? 'nothing finished' : `${count} finished`}`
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
