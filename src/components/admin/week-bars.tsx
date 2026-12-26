interface WeekBarsProps {
  title: string;
  unit: [string, string];
  weeks: { label: string; value: number }[];
}

/** Twelve weeks of one count, with the figure on each bar for screen readers and on hover. */
export function WeekBars({ title, unit, weeks }: WeekBarsProps): React.ReactElement {
  const top = Math.max(1, ...weeks.map((week) => week.value));
  const total = weeks.reduce((sum, week) => sum + week.value, 0);
  const say = (value: number): string => `${value} ${value === 1 ? unit[0] : unit[1]}`;
  return (
    <figure className="adm-bars">
      <figcaption>
        <strong>{total.toLocaleString('en-GB')}</strong> {title}
      </figcaption>
      <ol>
        {weeks.map((week) => (
          <li key={week.label} tabIndex={0} aria-label={`Week of ${week.label}: ${say(week.value)}`}>
            <i style={{ height: `${(week.value / top) * 100}%` }} />
            <span aria-hidden="true">
              {week.label}: {say(week.value)}
            </span>
          </li>
        ))}
      </ol>
      <p aria-hidden="true">
        <span>{weeks[0]?.label}</span>
        <span>This week</span>
      </p>
    </figure>
  );
}
