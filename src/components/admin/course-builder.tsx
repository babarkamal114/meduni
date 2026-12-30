'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { addModule, duplicateTree, moveTo } from '@/app/admin/learning/actions';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { draftLessons, moduleWarning } from '@/lib/admin/warnings';
import type { AdminCourse, AdminModule } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';
import { LessonList } from './lesson-list';
import { QuickPublish } from './quick-publish';
import { SortList } from './sort-list';

const ADD: { type: string; label: string; icon: AppIconName }[] = [
  { type: 'video', label: 'Video', icon: 'video' },
  { type: 'reading', label: 'Reading', icon: 'learning' },
  { type: 'quiz', label: 'Quiz', icon: 'quiz' },
];

/** The buttons that start a new lesson of each kind. */
export function AddLesson({ moduleId, title, label = 'Add a lesson' }: { moduleId: string; title: string; label?: string }): React.ReactElement {
  return (
    <p className="build-add">
      <span>{label}</span>
      {ADD.map((item) => (
        <Link key={item.type} href={`/admin/learning/modules/${moduleId}/lessons/new?type=${item.type}`} aria-label={`Add a ${item.label.toLowerCase()} to ${title}`}>
          <AppIcon name={item.icon} size={18} />
          {item.label}
        </Link>
      ))}
    </p>
  );
}

function useMove(): (kind: 'module' | 'lesson', id: string, to: { id: string; title: string }) => void {
  const router = useRouter();
  const toast = useToast();
  return (kind, id, to) => {
    void moveTo(kind, id, to.id)
      .catch(() => ({ success: false as const, error: 'It could not be moved. Try again.' }))
      .then((result) => {
        toast(result.success ? { body: `Moved to ${to.title}` } : { body: result.error, type: 'error' });
        if (result.success) router.refresh();
      });
  };
}

interface CourseBuilderProps {
  course: AdminCourse;
  /** Other courses a module can move to. */
  others: { id: string; title: string }[];
}

/** The whole course on one page: modules in order, lessons inside them, all draggable. */
export function CourseBuilder({ course, others }: CourseBuilderProps): React.ReactElement {
  const router = useRouter();
  const move = useMove();
  const [title, setTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const field = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [shut, setShut] = useState<string[]>([]);
  const memory = `build:${course.id}`;

  // Closed modules stay closed when you come back from a lesson, except the one you came from.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(memory) ?? '[]') as string[];
      setShut(saved.filter((id) => `#${id}` !== window.location.hash));
    } catch {
      // Nothing was remembered, so everything starts open.
    }
  }, [memory]);
  const close = (next: string[]): void => {
    setShut(next);
    try {
      sessionStorage.setItem(memory, JSON.stringify(next));
    } catch {
      // Storage can be off. The list still works, it just forgets.
    }
  };
  const allShut = course.modules.length > 0 && course.modules.every((module) => shut.includes(module.id));

  const add = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!title.trim()) return field.current?.focus();
    start(async () => {
      const result = await addModule(course.id, title).catch(() => ({ success: false as const, error: 'It could not be added. Try again.' }));
      if (!result.success) return setError(result.error);
      setTitle('');
      setError(null);
      toast({ body: 'Module added as a draft' });
      router.refresh();
    });
  };

  return (
    <section className="build" aria-label="Modules and lessons">
      {course.modules.length > 1 ? (
        <p className="build-tools">
          <span>Everything here saves by itself. Drag to change the order.</span>
          <button type="button" onClick={() => close(allShut ? [] : course.modules.map((module) => module.id))}>
            {allShut ? 'Open all' : 'Close all'}
          </button>
        </p>
      ) : null}
      {course.modules.length ? (
        <SortList
          kind="module"
          className="build-modules"
          items={course.modules.map((module) => {
            const href = `/admin/learning/modules/${module.id}/edit`;
            const isShut = shut.includes(module.id);
            const drafts = draftLessons(module);
            const siblings = course.modules.filter((other) => other.id !== module.id);
            return {
              id: module.id,
              title: module.title,
              content: (
                <div id={module.id}>
                  <header>
                    <button
                      type="button"
                      className="build-fold"
                      aria-expanded={!isShut}
                      aria-label={`Lessons in ${module.title}`}
                      onClick={() => close(isShut ? shut.filter((id) => id !== module.id) : [...shut, module.id])}
                    >
                      <AppIcon name="down" size={20} />
                    </button>
                    <div>
                      <h2>
                        <Link href={href}>{module.title}</Link>
                        {module.isDraft ? <span className="adm-draft">Draft</span> : null}
                      </h2>
                      <p>
                        {module.lessons.length} {module.lessons.length === 1 ? 'lesson' : 'lessons'}
                        {module.started ? `, ${module.started.toLocaleString('en-GB')} started` : ''}
                        {drafts ? `, ${drafts} in drafts` : ''}
                        {module.lessons.length && !module.lessons.some((lesson) => lesson.isQuiz) ? ', no quiz' : ''}
                      </p>
                    </div>
                    <Link href={href} className="build-details" aria-label={`Edit details of ${module.title}`}>
                      Edit details
                    </Link>
                    {module.isDraft && module.lessons.some((lesson) => !lesson.issues.length) ? <QuickPublish kind="module" id={module.id} title={module.title} label="Publish module" /> : null}
                    <ItemMenu
                      kind="module"
                      id={module.id}
                      title={module.title}
                      isDraft={module.isDraft}
                      viewHref={`/dashboard/learning/module/${module.slug}`}
                      consequence={[course.sold ? `${course.sold} ${course.sold === 1 ? 'person has' : 'people have'} paid for this course, and this module is part of what they bought.` : '', moduleWarning(module)].filter(Boolean).join(' ') || undefined}
                      draftsInside={drafts}
                      duplicate={() => duplicateTree('module', module.id)}
                      extra={[
                        ...others.map((other) => ({ label: `Move to ${other.title}`, onClick: () => move('module', module.id, other) })),
                      ]}
                    />
                  </header>
                  {isShut ? null : (
                    <>
                      {module.lessons.length ? <LessonList module={module} moveTo={siblings} onMove={(id, to) => move('lesson', id, to)} /> : <p className="app-quiet">No lessons yet. Add the first one below, and finish the module with a quiz.</p>}
                      <AddLesson moduleId={module.id} title={module.title} />
                    </>
                  )}
                </div>
              ),
            };
          })}
        />
      ) : (
        <p className="app-quiet">Start with a module, such as “Reading an ECG”. Then add its lessons.</p>
      )}
      <form className="build-new" onSubmit={add}>
        <label htmlFor="new-module">New module</label>
        <input id="new-module" ref={field} value={title} maxLength={200} placeholder="Module title" onChange={(event) => setTitle(event.target.value)} aria-invalid={error ? true : undefined} />
        <Button type="submit" label="Add module" variant="secondary" size="md" isLoading={busy} />
        {error ? (
          <p className="adm-problem" role="alert">
            {error}
          </p>
        ) : null}
      </form>
    </section>
  );
}

/** Modules that no course holds, with a way to put each one in a course. */
export function LooseModules({ modules, courses }: { modules: AdminModule[]; courses: { id: string; title: string }[] }): React.ReactElement {
  const move = useMove();
  return (
    <section className="build-loose">
      <h2>Not in a course</h2>
      <p>Learners cannot see these until you put them in one.</p>
      <ul className="adm-rows">
        {modules.map((module) => (
          <li key={module.id}>
            <AppIcon name="learning" />
            <div>
              <h3>
                <Link href={`/admin/learning/modules/${module.id}/edit`}>{module.title}</Link>
              </h3>
              <p>
                {module.lessons.length} {module.lessons.length === 1 ? 'lesson' : 'lessons'}
              </p>
            </div>
            <select
              aria-label={`Put ${module.title} in a course`}
              value=""
              disabled={!courses.length}
              onChange={(event) => {
                const to = courses.find((course) => course.id === event.target.value);
                if (to) move('module', module.id, to);
              }}
            >
              <option value="">{courses.length ? 'Put in a course' : 'Add a course first'}</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
            <ItemMenu kind="module" id={module.id} title={module.title} isDraft={module.isDraft} viewHref={`/dashboard/learning/module/${module.slug}`} consequence={moduleWarning(module)} />
          </li>
        ))}
      </ul>
    </section>
  );
}
