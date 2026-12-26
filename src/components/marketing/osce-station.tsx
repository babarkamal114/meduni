'use client';

import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';

const STATION_SECONDS = 8 * 60;

const MARKS = [
  {
    title: 'History',
    items: ['Asks about onset', 'Asks about triggers', 'Asks about hearing symptoms', 'Screens for neurological red flags'],
  },
  {
    title: 'Examination',
    items: ['Assesses gait', 'Examines eye movements', 'Carries out a bedside vestibular assessment'],
  },
  {
    title: 'Explanation',
    items: ['Explains the differential diagnosis clearly', 'Sets out an escalation plan', 'Communicates urgent priorities safely'],
  },
];

const TOTAL = MARKS.reduce((sum, group) => sum + group.items.length, 0);

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function OsceStation(): React.ReactElement {
  const [left, setLeft] = useState(STATION_SECONDS);
  const [running, setRunning] = useState(false);
  const [marked, setMarked] = useState<string[]>([]);

  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(next);
      if (next === 0) setRunning(false);
    }, 250);
    return () => window.clearInterval(timer);
    // The end time is fixed when the clock starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const finished = left === 0;
  const untouched = left === STATION_SECONDS;
  const turn = 1 - left / STATION_SECONDS;

  return (
    <div className="mu-station">
      <div className="mu-station-brief">
        <svg viewBox="0 0 200 200" className="mu-clock" aria-hidden="true">
          <circle cx="100" cy="100" r="92" />
          {Array.from({ length: 48 }, (_, i) => (
            <line key={i} x1="100" y1={i % 6 === 0 ? 14 : 18} x2="100" y2="24" transform={`rotate(${i * 7.5} 100 100)`} />
          ))}
          <circle
            className="mu-clock-progress"
            cx="100"
            cy="100"
            r="92"
            pathLength={1}
            strokeDasharray={`${turn} 1`}
            transform="rotate(-90 100 100)"
          />
          <text x="100" y="113" textAnchor="middle">
            {clock(left)}
          </text>
        </svg>
        <h2>Sudden dizziness in the emergency department</h2>
        <p>
          You are the junior doctor assessing a patient in the emergency department with sudden onset dizziness. Take a
          focused history, explain your differential diagnosis, and outline your immediate management plan.
        </p>
        <div className="mu-actions">
          <Button
            label={running ? 'Pause the clock' : untouched ? 'Start the station' : finished ? 'Time is up' : 'Carry on'}
            variant="primary"
            size="lg"
            isDisabled={finished}
            onClick={() => setRunning(!running)}
          />
          {!untouched ? (
            <Button
              label="Start again"
              variant="secondary"
              size="lg"
              onClick={() => {
                setRunning(false);
                setLeft(STATION_SECONDS);
                setMarked([]);
              }}
            />
          ) : null}
        </div>
        <p className="mu-visually-hidden" role="status">
          {finished ? 'Time is up. Mark your performance.' : ''}
        </p>
      </div>
      <div className="mu-marks">
        <h2>Mark sheet</h2>
        <p>Practise with a friend as the examiner, or tick off what you covered once the time is up.</p>
        {MARKS.map((group) => (
          <fieldset key={group.title}>
            <legend>{group.title}</legend>
            {group.items.map((item) => (
              <CheckboxInput
                key={item}
                label={item}
                value={marked.includes(item)}
                onChange={(checked) => setMarked((now) => (checked ? [...now, item] : now.filter((x) => x !== item)))}
              />
            ))}
          </fieldset>
        ))}
        <p className="mu-score" aria-live="polite">
          <strong>
            {marked.length} of {TOTAL}
          </strong>{' '}
          points covered
        </p>
      </div>
    </div>
  );
}
