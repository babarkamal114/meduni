'use client';

import Link from 'next/link';
import { AppIcon } from '@/components/dashboard/app-icon';
import { SliceMeter } from '@/components/dashboard/slice-meter';
import { moduleWarning } from '@/lib/admin/warnings';
import type { AdminModule } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';
import { SortList } from './sort-list';

export function Issues({ issues }: { issues: string[] }): React.ReactElement | null {
  if (!issues.length) return null;
  return (
    <ul className="adm-issues">
      {issues.map((issue) => (
        <li key={issue}>
          <AppIcon name="warning" size={18} />
          {issue}
        </li>
      ))}
    </ul>
  );
}

export function ModuleList({ modules }: { modules: AdminModule[] }): React.ReactElement {
  return (
    <SortList
      kind="module"
      className="adm-rows"
      items={modules.map((module) => {
        const live = module.lessons.filter((lesson) => !lesson.isDraft).length;
        const total = module.lessons.length;
        const href = `/admin/learning/modules/${module.id}/edit`;
        return {
          id: module.id,
          title: module.title,
          content: (
            <>
              <SliceMeter done={module.isDraft ? 0 : live} total={total} size={60} />
              <div>
                <h2>
                  <Link href={href}>{module.title}</Link>
                  {module.isDraft ? <span className="adm-draft">Draft</span> : null}
                </h2>
                <p>
                  {total} {total === 1 ? 'lesson' : 'lessons'}
                  {live < total ? `, ${total - live} in drafts` : ''}. Pass mark {module.passPercent}%.
                </p>
                <Issues issues={module.issues} />
              </div>
              <dl>
                <div>
                  <dt>Started</dt>
                  <dd>{module.started.toLocaleString('en-GB')}</dd>
                </div>
                <div>
                  <dt>Certified</dt>
                  <dd>{module.certified.toLocaleString('en-GB')}</dd>
                </div>
              </dl>
              <ItemMenu
                kind="module"
                id={module.id}
                title={module.title}
                isDraft={module.isDraft}
                viewHref={`/dashboard/learning/module/${module.slug}`}
                consequence={moduleWarning(module)}
                extra={[
                  { label: 'Edit', href },
                  { label: 'Add a lesson', href: `/admin/learning/modules/${module.id}/lessons/new` },
                ]}
              />
            </>
          ),
        };
      })}
    />
  );
}
