'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { scoreWarning } from '@/lib/admin/warnings';
import type { AdminItem } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';
import { Issues } from './module-list';
import { SortList } from './sort-list';

const ICONS: Record<AdminItem['type'], AppIconName> = { case: 'case', pdf: 'pdf', video: 'video', quiz: 'quiz' };

/** Case studies and weekly materials share this list. */
export function ItemList({ kind, items }: { kind: 'case' | 'material'; items: AdminItem[] }): React.ReactElement {
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const shown = useMemo(
    () => items.filter((item) => (type === 'all' || item.type === type) && (!words || `${item.title} ${item.meta.join(' ')}`.toLowerCase().includes(words))),
    [items, type, words]
  );
  const isFiltered = type !== 'all' || Boolean(words);
  const base = kind === 'case' ? '/admin/learning/case-studies' : '/admin/content';
  const view = kind === 'case' ? '/dashboard/learning/case-study' : '/dashboard/learning/content';

  return (
    <>
      <div className="app-filters">
        {kind === 'material' ? (
          <SegmentedControl label="Type" value={type} onChange={setType}>
            <SegmentedControlItem value="all" label="All" />
            <SegmentedControlItem value="pdf" label="PDFs" />
            <SegmentedControlItem value="video" label="Videos" />
            <SegmentedControlItem value="quiz" label="Quizzes" />
          </SegmentedControl>
        ) : null}
        <TextInput label="Search" isLabelHidden type="search" placeholder="Search by title" value={query} onChange={setQuery} hasClear width="260px" />
        {isFiltered ? <p className="app-meta">Clear the filters to change the order.</p> : null}
      </div>
      {shown.length === 0 ? <p className="app-quiet">Nothing matches that.</p> : null}
      <SortList
        kind={kind}
        className="adm-rows"
        isLocked={isFiltered}
        items={shown.map((item) => ({
          id: item.id,
          title: item.title,
          content: (
            <>
              <AppIcon name={ICONS[item.type]} size={26} />
              <div>
                <h2>
                  <Link href={`${base}/${item.id}/edit`}>{item.title}</Link>
                  {item.isDraft ? <span className="adm-draft">Draft</span> : null}
                </h2>
                <p>{item.meta.join(', ')}</p>
                <Issues issues={item.issues} />
              </div>
              {item.type === 'case' || item.type === 'quiz' ? (
                <dl>
                  <div>
                    <dt>Took quiz</dt>
                    <dd>{item.attempts.toLocaleString('en-GB')}</dd>
                  </div>
                  <div>
                    <dt>Passed</dt>
                    <dd>{item.passed.toLocaleString('en-GB')}</dd>
                  </div>
                </dl>
              ) : null}
              <ItemMenu
                kind={kind}
                id={item.id}
                title={item.title}
                isDraft={item.isDraft}
                viewHref={`${view}/${item.id}`}
                consequence={scoreWarning(item.attempts)}
                extra={[{ label: 'Edit', href: `${base}/${item.id}/edit` }]}
              />
            </>
          ),
        }))}
      />
    </>
  );
}
