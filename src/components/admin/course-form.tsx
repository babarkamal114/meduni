'use client';

import { NumberInput } from '@astryxdesign/core/NumberInput';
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

const PRICES = [
  { isPaid: false, name: 'Free', hint: 'Open to anyone with an account.' },
  { isPaid: true, name: 'Paid', hint: 'People pay once by card. Visitors can buy it without an account, just like a webinar ticket.' },
];

export function CourseForm({ course }: { course?: AdminCourse }): React.ReactElement {
  const editor = useEditor<CourseInput>({
    initial: { title: course?.title ?? '', slug: course?.slug ?? '', description: course?.description ?? '', coverUrl: course?.coverUrl ?? '', lockMode: course?.lockMode ?? 'course', isPaid: Boolean(course?.pence), price: course?.pence ? course.pence / 100 : null },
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
        <section id="price">
          <h2>Price</h2>
          <div className="lock-modes is-pair" role="radiogroup" aria-label="Price">
            {PRICES.map((option) => (
              <label key={option.name} className={values.isPaid === option.isPaid ? 'is-picked' : ''}>
                <input type="radio" name="isPaid" checked={values.isPaid === option.isPaid} onChange={() => set({ isPaid: option.isPaid })} />
                <span>
                  <strong>{option.name}</strong>
                  {option.hint}
                </span>
              </label>
            ))}
          </div>
          {values.isPaid ? <NumberInput label="Price in pounds" isRequired min={0} step={1} width="220px" hasClear value={values.price} onChange={(price: number | null) => set({ price })} status={status('price')} /> : null}
          {course && values.isPaid && !course.pence && course.started ? (
            <p className="app-notice">
              {course.started} {course.started === 1 ? 'person has' : 'people have'} already started this course for free. They keep it. Only new learners pay.
            </p>
          ) : null}
          {course?.pence && values.isPaid && values.price !== course.pence / 100 && course.sold ? <p className="app-notice">People who have already bought it keep it. Only new buyers pay the new price.</p> : null}
          {course?.pence && !values.isPaid ? <p className="app-notice">This opens the course to everyone with an account. {course.sold ? 'Nobody is refunded automatically.' : ''}</p> : null}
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
      <SaveBar editor={editor} isLive={course ? !course.isDraft : false} />
    </>
  );
}
