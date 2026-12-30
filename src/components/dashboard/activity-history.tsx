'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { loadActivity } from '@/app/dashboard/activity/actions';
import type { ActivityFilter, ActivityItem, ActivityPage } from '@/lib/data/activity';
import { ActivityList } from './activity-feed';

const FILTERS: { id: ActivityFilter; label: string; none: string }[] = [
  { id: 'all', label: 'All', none: '' },
  { id: 'lessons', label: 'Lessons', none: 'Lessons you finish are listed here.' },
  { id: 'quizzes', label: 'Quizzes', none: 'Quizzes you take are listed here, with your score.' },
  { id: 'webinars', label: 'Webinars', none: 'Webinars you book are listed here.' },
];

function byDay(items: ActivityItem[]): { day: string; label: string; items: ActivityItem[] }[] {
  const days = new Map<string, { day: string; label: string; items: ActivityItem[] }>();
  items.forEach((item) => {
    const entry = days.get(item.day) ?? { day: item.day, label: item.dayLabel, items: [] };
    entry.items.push(item);
    days.set(item.day, entry);
  });
  return [...days.values()];
}

interface ActivityHistoryProps {
  filter: ActivityFilter;
  first: ActivityPage;
  /** How many there are in all for this filter. */
  total: number;
}

export function ActivityHistory({ filter, first, total }: ActivityHistoryProps): React.ReactElement {
  const router = useRouter();
  const list = useRef<HTMLDivElement>(null);
  const [older, setOlder] = useState<ActivityItem[]>([]);
  const [cursor, setCursor] = useState(first.cursor);
  const [failed, setFailed] = useState(false);
  const [firstNew, setFirstNew] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const [switching, startSwitching] = useTransition();

  const known = new Set(first.items.map((item) => item.key));
  const items = [...first.items, ...older.filter((item) => !known.has(item.key))];
  const current = FILTERS.find((item) => item.id === filter)!;

  // Keyboard and screen reader users land on the first of the new entries, not back at the top.
  useEffect(() => {
    if (!firstNew) return;
    const row = [...(list.current?.querySelectorAll<HTMLElement>('[data-key]') ?? [])].find((element) => element.dataset.key === firstNew);
    if (row) {
      row.tabIndex = -1;
      row.focus({ preventScroll: true });
    }
  }, [firstNew]);

  const loadMore = (): void => {
    if (!cursor) return;
    startLoading(async () => {
      const page = await loadActivity({ filter, cursor }).catch(() => null);
      if (!page) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setOlder((now) => [...now, ...page.items]);
      setCursor(page.cursor);
      setFirstNew(page.items[0]?.key ?? null);
    });
  };

  return (
    <div ref={list} className={`app-history-list ${switching ? 'is-busy' : ''}`} aria-busy={switching || loading}>
      <SegmentedControl
        label="Show"
        value={filter}
        onChange={(value) => startSwitching(() => router.replace(value === 'all' ? '/dashboard/activity' : `/dashboard/activity?show=${value}`, { scroll: false }))}
      >
        {FILTERS.map((item) => (
          <SegmentedControlItem key={item.id} value={item.id} label={item.label} />
        ))}
      </SegmentedControl>

      {items.length === 0 ? <p className="app-quiet">{current.none}</p> : null}
      {byDay(items).map((day) => (
        <section key={day.day}>
          <h2>{day.label}</h2>
          <ActivityList items={day.items} />
        </section>
      ))}

      {items.length ? (
        <footer>
          {cursor ? <Button label={failed ? 'Try again' : 'Load more'} variant="secondary" size="md" isLoading={loading} onClick={loadMore} /> : null}
          <p role="status">
            {failed
              ? 'That did not load. Check your connection.'
              : cursor
                ? `Showing ${items.length}${total > items.length ? ` of ${total}` : ''}`
                : items.length > first.items.length || total > 4
                  ? `That is everything, ${items.length} in all.`
                  : ''}
          </p>
        </footer>
      ) : null}
    </div>
  );
}
