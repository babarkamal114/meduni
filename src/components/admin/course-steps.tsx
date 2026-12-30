import Link from 'next/link';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { AdminCourse } from '@/lib/data/admin';
import type { Issue } from './publish-panel';

/** What is unfinished in a course, each with the page that fixes it. */
export function courseIssues(course: AdminCourse): Issue[] {
  return course.modules.flatMap((module): Issue[] =>
    module.lessons.length
      ? module.lessons
          .filter((lesson) => lesson.issues.length)
          .map((lesson) => ({ text: `${lesson.title}: ${lesson.issues[0].toLowerCase()}`, href: `/admin/learning/modules/${module.id}/lessons/${lesson.id}/edit` }))
      : [{ text: `${module.title}: no lessons yet`, href: `/admin/courses/${course.id}#${module.id}` }]
  );
}

/** The steps from a new course to a published one, ticked as they are done. */
export function CourseSteps({ course }: { course: AdminCourse }): React.ReactElement {
  const page = `/admin/courses/${course.id}`;
  const issues = courseIssues(course);
  const steps = [
    { name: 'Name the course', done: true },
    { name: 'Describe it', done: Boolean(course.description), href: `${page}?tab=details` },
    { name: 'Add a module', done: course.modules.length > 0, href: page },
    { name: 'Add lessons', done: course.lessons > 0 && course.modules.every((module) => module.lessons.length), href: page },
    { name: 'Finish every lesson', done: course.lessons > 0 && !issues.length, href: issues[0]?.href },
    { name: 'Write the final quiz', done: Boolean(course.finalQuiz?.isLive), href: `${page}?tab=final` },
    { name: 'Publish', done: false },
  ];
  const next = steps.findIndex((step) => !step.done);
  return (
    <section className="course-steps">
      <h2>Getting it ready</h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step.name} className={step.done ? 'is-done' : index === next ? 'is-next' : ''}>
            <span aria-hidden="true">{step.done ? <AppIcon name="check" size={15} /> : index + 1}</span>
            {step.done || !step.href ? step.name : <Link href={step.href}>{step.name}</Link>}
            {step.done ? <span className="mu-visually-hidden"> (done)</span> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
