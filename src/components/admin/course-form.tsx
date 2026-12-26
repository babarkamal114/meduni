'use client';

import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { saveCourse } from '@/app/admin/learning/actions';
import type { AdminCourse } from '@/lib/data/admin';
import type { CourseInput } from '@/lib/validations/admin';
import { SaveBar } from './save-bar';
import { UploadField } from './upload-field';
import { useEditor } from './use-editor';

const LOCKS: { id: CourseInput['lockMode']; name: string; hint: string }[] = [
  { id: 'course', name: 'One lesson at a time', hint: 'Each lesson opens when the one before it is finished, right through the course.' },
  { id: 'module', name: 'Any module, lessons in order', hint: 'Learners pick a module. Inside it, lessons open one at a time.' },
  { id: 'off', name: 'Everything open', hint: 'No locks. Learners take lessons in any order.' },
];

export function CourseForm({ course }: { course?: AdminCourse }): React.ReactElement {
  const editor = useEditor<CourseInput>({
    initial: { title: course?.title ?? '', slug: course?.slug ?? '', description: course?.description ?? '', coverUrl: course?.coverUrl ?? '', lockMode: course?.lockMode ?? 'course' },
    save: (values) => saveCourse(course?.id ?? null, values),
    createdHref: course ? undefined : (id) => `/admin/courses/${id}`,
  });
  const { values, set, status } = editor;
  return (
    <>
      <form
        className="adm-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void editor.submit();
        }}
      >
        <section>
          <h2>Course details</h2>
          <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
          <TextArea label="Description" description="One or two sentences on what a learner will be able to do" rows={3} width="100%" value={values.description} onChange={(description) => set({ description })} status={status('description')} />
          <UploadField kind="picture" label="Cover picture" description="Optional" value={values.coverUrl} onChange={(coverUrl) => set({ coverUrl })} status={status('coverUrl')} />
        </section>
        <section>
          <h2>How lessons open</h2>
          <div className="lock-modes" role="radiogroup" aria-label="How lessons open">
            {LOCKS.map((mode) => (
              <label key={mode.id} className={values.lockMode === mode.id ? 'is-picked' : ''}>
                <input type="radio" name="lockMode" checked={values.lockMode === mode.id} onChange={() => set({ lockMode: mode.id })} />
                <span>
                  <strong>{mode.name}</strong>
                  {mode.hint}
                </span>
              </label>
            ))}
          </div>
          {course ? (
            <TextInput label="Web address" description={`/dashboard/learning/course/${values.slug}. Changing it breaks links people have saved.`} width="100%" value={values.slug} onChange={(slug) => set({ slug })} status={status('slug')} />
          ) : null}
        </section>
      </form>
      <SaveBar editor={editor} />
    </>
  );
}
