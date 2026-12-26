'use client';

import type { DropdownMenuOption } from '@astryxdesign/core/DropdownMenu';
import { duplicateLesson } from '@/app/admin/learning/actions';
import type { AdminLesson } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';

interface LessonMenuProps {
  module: { id: string; slug: string };
  lesson: AdminLesson;
  afterDelete?: string;
  extra?: DropdownMenuOption[];
}

export function LessonMenu({ module, lesson, afterDelete, extra }: LessonMenuProps): React.ReactElement {
  return (
    <ItemMenu
      kind="lesson"
      id={lesson.id}
      title={lesson.title}
      isDraft={lesson.isDraft}
      viewHref={`/dashboard/learning/module/${module.slug}/lesson/${lesson.id}`}
      consequence={lesson.finished ? `${lesson.finished} ${lesson.finished === 1 ? 'person has' : 'people have'} finished it. Their record of it goes too.` : undefined}
      afterDelete={afterDelete}
      duplicate={() => duplicateLesson(lesson.id)}
      duplicatedHref={(copy) => `/admin/learning/modules/${module.id}/lessons/${copy}/edit`}
      extra={extra}
    />
  );
}
