'use client';

import Link from 'next/link';
import { SliceMeter } from '@/components/dashboard/slice-meter';
import { courseWarning } from '@/lib/admin/warnings';
import type { AdminCourse } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';
import { Issues } from './module-list';
import { SortList } from './sort-list';

const LOCKS = { course: 'One lesson at a time', module: 'Lessons in order inside each module', off: 'Every lesson open' };

export function CourseList({ courses }: { courses: AdminCourse[] }): React.ReactElement {
  return (
    <SortList
      kind="course"
      className="adm-rows"
      items={courses.map((course) => {
        const href = `/admin/courses/${course.id}`;
        const live = course.isDraft ? 0 : course.modules.reduce((sum, module) => sum + (module.isDraft ? 0 : module.lessons.filter((lesson) => !lesson.isDraft).length), 0);
        return {
          id: course.id,
          title: course.title,
          content: (
            <>
              <SliceMeter done={live} total={course.lessons} size={60} />
              <div>
                <h2>
                  <Link href={href}>{course.title}</Link>
                  {course.isDraft ? <span className="adm-draft">Draft</span> : null}
                </h2>
                <p>
                  {course.modules.length} {course.modules.length === 1 ? 'module' : 'modules'}, {course.lessons} {course.lessons === 1 ? 'lesson' : 'lessons'}
                  {course.drafts ? `, ${course.drafts} in drafts` : ''}. {LOCKS[course.lockMode]}.
                </p>
                <Issues issues={course.issues} />
              </div>
              <dl>
                <div>
                  <dt>Started</dt>
                  <dd>{course.started.toLocaleString('en-GB')}</dd>
                </div>
                <div>
                  <dt>Finished</dt>
                  <dd>{course.finished.toLocaleString('en-GB')}</dd>
                </div>
              </dl>
              <ItemMenu
                kind="course"
                id={course.id}
                title={course.title}
                isDraft={course.isDraft}
                viewHref={`/dashboard/learning/course/${course.slug}`}
                consequence={courseWarning(course)}
                extra={[{ label: 'Edit', href }]}
              />
            </>
          ),
        };
      })}
    />
  );
}
