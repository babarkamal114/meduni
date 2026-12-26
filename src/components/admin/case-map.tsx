export interface MapStep {
  key: string;
  title: string;
  choices: { label: string; next: string; correct: boolean }[];
}

const ROW = 62;

/** Steps a learner can get to, starting from the first. */
export function reachable(steps: MapStep[]): Set<string> {
  const seen = new Set<string>();
  const queue = steps.length ? [steps[0].key] : [];
  while (queue.length) {
    const key = queue.pop()!;
    if (seen.has(key)) continue;
    seen.add(key);
    steps.find((step) => step.key === key)?.choices.filter((choice) => choice.label.trim()).forEach((choice) => queue.push(choice.next));
  }
  return seen;
}

/** The case as a line diagram: one row per step, and a curve for every choice. */
export function CaseMap({ steps, onPick }: { steps: MapStep[]; onPick: (key: string) => void }): React.ReactElement {
  const rows = [...steps.map((step) => ({ key: step.key, title: step.title.trim() || 'Untitled step' })), { key: 'outcome', title: 'Outcome' }];
  const at = new Map(rows.map((row, index) => [row.key, 26 + index * ROW]));
  const seen = reachable(steps);
  return (
    <figure className="adm-map">
      <div style={{ height: rows.length * ROW }}>
        <svg width="84" height={rows.length * ROW} aria-hidden="true">
          {steps.flatMap((step) =>
            step.choices
              .filter((choice) => choice.label.trim() && at.has(choice.next) && choice.next !== step.key)
              .map((choice, index) => {
                const from = at.get(step.key)!;
                const to = at.get(choice.next)!;
                const bend = Math.min(66, 16 + Math.abs(to - from) * 0.16 + index * 9);
                return <path key={`${step.key}${index}`} d={`M72 ${from}C${72 - bend} ${from} ${72 - bend} ${to} 72 ${to}`} className={choice.correct ? 'is-right' : ''} />;
              })
          )}
          {rows.map((row) => (
            <circle key={row.key} cx="72" cy={at.get(row.key)} r="5" className={seen.has(row.key) ? 'is-reached' : ''} />
          ))}
        </svg>
        <ol>
          {rows.map((row) => (
            <li key={row.key}>
              <button type="button" onClick={() => onPick(row.key)}>
                {row.title}
                {!seen.has(row.key) ? <small>No choice leads here</small> : null}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figcaption>Solid lines are the better decisions.</figcaption>
    </figure>
  );
}
