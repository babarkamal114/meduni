'use client';

import Link from 'next/link';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { AdminModule } from '@/lib/data/admin';
import { LessonMenu } from './lesson-menu';
import { Issues } from './module-list';
import { QuickPublish } from './quick-publish';
import { SortList } from './sort-list';

type Place = { id: string; title: string };

interface LessonListProps {
  module: AdminModule;
  /** Other modules a lesson can move to. */
  moveTo?: Place[];
  onMove?: (lessonId: string, to: Place) => void;
}

export function LessonList({ module, moveTo = [], onMove }: LessonListProps): React.ReactElement {
  const base = `/admin/learning/modules/${module.id}/lessons`;
  return (
    <SortList
      kind="lesson"
      className="adm-rows adm-lessons"
      items={module.lessons.map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        content: (
          <>
            <AppIcon name={lesson.isQuiz ? 'quiz' : lesson.hasVideo ? 'video' : 'learning'} />
            <div>
              <h3>
                <Link href={`${base}/${lesson.id}/edit`}>{lesson.title}</Link>
                {lesson.isDraft ? <span className="adm-draft">Draft</span> : null}
              </h3>
              <p>
                {[
                  lesson.isQuiz ? `Quiz, ${lesson.questions} ${lesson.questions === 1 ? 'question' : 'questions'}` : lesson.hasVideo ? 'Video lesson' : 'Reading',
                  lesson.minutes,
                  lesson.finished ? `${lesson.finished.toLocaleString('en-GB')} finished` : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              <Issues issues={lesson.issues} />
            </div>
            {lesson.isDraft && !lesson.issues.length ? <QuickPublish kind="lesson" id={lesson.id} title={lesson.title} /> : null}
            <LessonMenu module={module} lesson={lesson} extra={[{ label: 'Edit', href: `${base}/${lesson.id}/edit` }, ...moveTo.map((to) => ({ label: `Move to ${to.title}`, onClick: () => onMove?.(lesson.id, to) }))]} />
          </>
        ),
      }))}
    />
  );
}
