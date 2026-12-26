import type { LearnerCourse } from '@/lib/data/learner';
import type { PulseStep } from './pulse-track';

/** Turns a course into the groups the heart trace draws. */
export function pulseGroups(course: LearnerCourse): { title: string; steps: PulseStep[] }[] {
  let waiting: string | undefined;
  return course.modules
    .filter((module) => module.total > 0)
    .map((module) => {
      if (course.lockMode === 'module') waiting = undefined;
      return {
        title: module.title,
        steps: module.lessons.map((lesson): PulseStep => {
          const step = {
            id: lesson.id,
            title: lesson.title,
            href: `/dashboard/learning/module/${module.slug}/lesson/${lesson.id}`,
            done: lesson.done,
            locked: lesson.locked,
            after: lesson.locked ? waiting : undefined,
          };
          if (!lesson.done) waiting ??= lesson.title;
          return step;
        }),
      };
    });
}
