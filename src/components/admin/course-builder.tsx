'use client';

import { useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { addModule, moveTo } from '@/app/admin/learning/actions';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { moduleWarning } from '@/lib/admin/warnings';
import type { AdminCourse, AdminModule } from '@/lib/data/admin';
import { ItemMenu } from './item-menu';
import { LessonList } from './lesson-list';
import { SortList } from './sort-list';

const ADD: { type: string; label: string; icon: AppIconName }[] = [
  { type: 'video', label: 'Video', icon: 'video' },
  { type: 'reading', label: 'Reading', icon: 'learning' },
  { type: 'quiz', label: 'Quiz', icon: 'quiz' },
];

/** The buttons that start a new lesson of each kind. */
export function AddLesson({ moduleId, title }: { moduleId: string; title: string }): React.ReactElement {
  return (
    <p className="build-add">
      <span>Add a lesson</span>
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

  const add = (event: React.FormEvent): void => {
    event.preventDefault();
    if (!title.trim()) return field.current?.focus();
    start(async () => {
      const result = await addModule(course.id, title).catch(() => ({ success: false as const, error: 'It could not be added. Try again.' }));
      if (!result.success) return setError(result.error);
      setTitle('');
      setError(null);
      router.refresh();
    });
  };

  return (
    <section className="build" aria-label="Modules and lessons">
      {course.modules.length ? (
        <SortList
          kind="module"
          className="build-modules"
          items={course.modules.map((module) => {
            const href = `/admin/learning/modules/${module.id}/edit`;
            const siblings = course.modules.filter((other) => other.id !== module.id);
            return {
              id: module.id,
              title: module.title,
              content: (
                <div>
                  <header>
                    <div>
                      <h2>
                        <Link href={href}>{module.title}</Link>
                        {module.isDraft ? <span className="adm-draft">Draft</span> : null}
                      </h2>
                      <p>
                        {module.lessons.length} {module.lessons.length === 1 ? 'lesson' : 'lessons'}
                        {module.started ? `, ${module.started.toLocaleString('en-GB')} started, ${module.certified.toLocaleString('en-GB')} certified` : ''}
                      </p>
                    </div>
                    <ItemMenu
                      kind="module"
                      id={module.id}
                      title={module.title}
                      isDraft={module.isDraft}
                      viewHref={`/dashboard/learning/module/${module.slug}`}
                      consequence={moduleWarning(module)}
                      extra={[
                        { label: 'Name, pass mark and details', href },
                        ...others.map((other) => ({ label: `Move to ${other.title}`, onClick: () => move('module', module.id, other) })),
                      ]}
                    />
                  </header>
                  {module.lessons.length ? <LessonList module={module} moveTo={siblings} onMove={(id, to) => move('lesson', id, to)} /> : null}
                  <AddLesson moduleId={module.id} title={module.title} />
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
