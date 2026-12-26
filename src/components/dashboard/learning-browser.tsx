'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import Link from 'next/link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import type { LearnerCase, LearnerCourse, LearnerMaterial } from '@/lib/data/learner';
import { AppIcon } from './app-icon';
import { pulseGroups } from './pulse-groups';
import { PulseTrack } from './pulse-track';
import { SliceMeter } from './slice-meter';

export type LearningTab = 'courses' | 'cases' | 'materials';

interface LearningBrowserProps {
  courses: LearnerCourse[];
  cases: LearnerCase[];
  materials: LearnerMaterial[];
  initialTab: LearningTab;
}

const TABS: { id: LearningTab; label: string }[] = [
  { id: 'courses', label: 'Courses' },
  { id: 'cases', label: 'Case studies' },
  { id: 'materials', label: 'Materials' },
];

const EMPTY: Record<LearningTab, string> = {
  courses: 'No courses have been published yet.',
  cases: 'No case studies have been published yet.',
  materials: 'No weekly materials have been published yet.',
};

const ACTION = { pdf: 'Read', video: 'Watch', quiz: 'Take quiz' } as const;

const sentence = (parts: (string | null | undefined | false)[]): string => parts.filter(Boolean).join(', ');
const capital = (text: string | null): string | null => (text ? text[0].toUpperCase() + text.slice(1) : null);

export function LearningBrowser({ courses, cases, materials, initialTab }: LearningBrowserProps): React.ReactElement {
  const [tab, setTab] = useState<LearningTab>(initialTab);
  const [query, setQuery] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const needle = useDeferredValue(query.trim().toLowerCase());

  const shown = useMemo(() => {
    const matches = (...texts: (string | null)[]): boolean => !needle || texts.some((text) => text?.toLowerCase().includes(needle));
    return {
      courses: courses.filter(
        (c) =>
          matches(c.title, c.description, ...c.modules.flatMap((m) => [m.title, ...m.lessons.map((l) => l.title)])) && !(hideDone && c.total > 0 && c.done === c.total)
      ),
      cases: cases.filter((c) => matches(c.title, c.description, c.specialty) && !(hideDone && c.passed)),
      materials: materials.filter((m) => matches(m.title, m.description, m.meta) && !(hideDone && m.passed)),
    };
  }, [courses, cases, materials, needle, hideDone]);

  const total = { courses, cases, materials }[tab].length;
  const filtered = needle || hideDone;

  return (
    <>
      <div className="app-filters">
        <SegmentedControl
          label="Type"
          value={tab}
          onChange={(value) => {
            setTab(value as LearningTab);
            window.history.replaceState(null, '', value === 'courses' ? '/dashboard/learning' : `/dashboard/learning?show=${value}`);
          }}
        >
          {TABS.map((item) => (
            <SegmentedControlItem key={item.id} value={item.id} label={item.label} />
          ))}
        </SegmentedControl>
        <TextInput label="Search learning" isLabelHidden type="search" placeholder="Search by topic" value={query} onChange={setQuery} hasClear width="260px" />
        <label className="app-tick">
          <input type="checkbox" checked={hideDone} onChange={(event) => setHideDone(event.target.checked)} />
          Hide finished
        </label>
      </div>

      {shown[tab].length === 0 ? (
        <p className="app-quiet" role="status">
          {total === 0 ? EMPTY[tab] : filtered ? 'Nothing matches. Try a different topic, or show finished items.' : EMPTY[tab]}
        </p>
      ) : null}

      {tab === 'courses' ? (
        <ul className="app-courses">
          {shown.courses.map((c) => (
            <li key={c.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.coverUrl ? <img src={c.coverUrl} alt="" /> : <SliceMeter done={c.done} total={c.total} size={148} />}
              <div>
                <h2>
                  <Link href={`/dashboard/learning/course/${c.slug}`}>{c.title}</Link>
                </h2>
                {c.description ? <p>{c.description}</p> : null}
                <p className="app-meta">
                  {c.total === 0
                    ? 'Lessons coming soon'
                    : `${c.modules.length} ${c.modules.length === 1 ? 'module' : 'modules'}, ${c.total} ${c.total === 1 ? 'lesson' : 'lessons'}. ${
                        c.done === c.total ? 'Finished' : c.next ? `${c.done ? 'Next' : 'Starts with'}: ${c.next.lesson.title}` : ''
                      }`}
                </p>
                {c.total ? <PulseTrack groups={pulseGroups(c)} /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {tab === 'cases' ? (
        <ul className="app-rows">
          {shown.cases.map((c) => (
            <li key={c.id}>
              <AppIcon name="case" size={26} />
              <div>
                <h2>
                  <Link href={`/dashboard/learning/case-study/${c.id}`}>{c.title}</Link>
                </h2>
                {c.description ? <p>{c.description}</p> : null}
                <p className="app-meta">{sentence([c.specialty, capital(c.difficulty), c.estimatedTime])}</p>
              </div>
              <span className={c.passed ? 'is-pass' : ''}>
                {c.passed ? (
                  <>
                    <AppIcon name="check" size={18} /> Passed, {c.bestScore}%
                  </>
                ) : c.bestScore !== null ? (
                  `Best score ${c.bestScore}%`
                ) : (
                  'Start case'
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {tab === 'materials' ? (
        <ul className="app-rows">
          {shown.materials.map((m) => (
            <li key={m.id}>
              <AppIcon name={m.type} size={26} />
              <div>
                <h2>
                  <Link href={`/dashboard/learning/content/${m.id}`}>{m.title}</Link>
                </h2>
                {m.description ? <p>{m.description}</p> : null}
                <p className="app-meta">{sentence([m.meta, m.estimatedTime !== m.meta && m.estimatedTime])}</p>
              </div>
              <span className={m.passed ? 'is-pass' : ''}>
                {m.passed ? (
                  <>
                    <AppIcon name="check" size={18} /> Passed
                  </>
                ) : (
                  ACTION[m.type]
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
