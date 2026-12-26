'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { LearnerCourse } from '@/lib/data/learner';
import { AppIcon } from './app-icon';
import { pulseGroups } from './pulse-groups';
import { SliceMeter } from './slice-meter';

/** The course as a list of modules. The one in progress starts open. */
export function CourseModules({ course }: { course: LearnerCourse }): React.ReactElement {
  const [told, setTold] = useState<string | null>(null);
  const after = new Map(pulseGroups(course).flatMap((group) => group.steps.map((step) => [step.id, step.after])));
  const currentModule = course.next?.module.id ?? course.modules[0]?.id;

  return (
    <div className="course-modules">
      {course.modules.map((module, index) => {
        const isLocked = module.total > 0 && module.lessons.every((lesson) => lesson.locked);
        const quizzes = module.lessons.filter((lesson) => lesson.isQuiz).length;
        return (
          <details key={module.id} id={module.slug} open={module.id === currentModule || undefined} className={isLocked ? 'is-locked' : ''}>
            <summary>
              <SliceMeter done={module.done} total={module.total} size={58} />
              <div>
                <h2>
                  <span className="mu-visually-hidden">Module {index + 1}: </span>
                  {module.title}
                </h2>
                <p>
                  {module.total === 0
                    ? 'Lessons coming soon'
                    : module.certifiedAt
                      ? 'Finished, certificate earned'
                      : isLocked
                        ? `${module.total} ${module.total === 1 ? 'lesson' : 'lessons'}, locked for now`
                        : `${module.done} of ${module.total} finished`}
                </p>
              </div>
              <AppIcon name={isLocked ? 'lock' : 'down'} />
            </summary>
            {module.description ? <p className="course-about">{module.description}</p> : null}
            <ol className="app-steps">
              {module.lessons.map((lesson, position) => {
                const isNext = lesson.id === course.next?.lesson.id;
                return (
                  <li key={lesson.id} className={lesson.done ? 'is-done' : lesson.locked ? 'is-locked' : isNext ? 'is-next' : ''}>
                    <span aria-hidden="true">{lesson.done ? <AppIcon name="check" size={18} /> : lesson.locked ? <AppIcon name="lock" size={17} /> : position + 1}</span>
                    {lesson.locked ? (
                      <button type="button" onClick={() => setTold(told === lesson.id ? null : lesson.id)} aria-expanded={told === lesson.id}>
                        {lesson.title}
                        <span className="mu-visually-hidden"> (locked)</span>
                        {told === lesson.id ? <em role="status">Finish “{after.get(lesson.id)}” to open this.</em> : null}
                      </button>
                    ) : (
                      <Link href={`/dashboard/learning/module/${module.slug}/lesson/${lesson.id}`}>
                        {lesson.title}
                        {lesson.done ? <span className="mu-visually-hidden"> (finished)</span> : null}
                      </Link>
                    )}
                    <small>
                      <AppIcon name={lesson.isQuiz ? 'quiz' : lesson.isVideo ? 'video' : 'learning'} size={18} />
                      {lesson.duration && lesson.duration !== 'TBA' ? lesson.duration : lesson.isQuiz ? 'Quiz' : lesson.isVideo ? 'Video' : 'Reading'}
                    </small>
                  </li>
                );
              })}
            </ol>
            <p className="course-about">
              {module.certifiedAt ? (
                <Link className="app-textlink" href={`/dashboard/learning/certificate/${module.slug}`}>
                  See your certificate
                </Link>
              ) : module.total > 0 ? (
                `Finish every lesson${quizzes ? ` and pass ${quizzes === 1 ? 'the quiz' : `all ${quizzes} quizzes`}` : ''} to earn the certificate for this module.`
              ) : null}
            </p>
          </details>
        );
      })}
    </div>
  );
}
