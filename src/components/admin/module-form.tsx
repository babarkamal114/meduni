'use client';

import { NumberInput } from '@astryxdesign/core/NumberInput';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { saveModule } from '@/app/admin/learning/actions';
import type { AdminModule } from '@/lib/data/admin';
import type { ModuleInput } from '@/lib/validations/admin';
import { SaveBar } from './save-bar';
import { useEditor } from './use-editor';

export function ModuleForm({ module }: { module: AdminModule }): React.ReactElement {
  const editor = useEditor<ModuleInput>({
    initial: { title: module.title, slug: module.slug, description: module.description, passPercent: module.passPercent },
    save: (values) => saveModule(module.id, values),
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
          <h2>Details</h2>
          <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
          <TextArea label="Description" description="One or two sentences on what a learner will be able to do" rows={3} width="100%" value={values.description} onChange={(description) => set({ description })} status={status('description')} />
          <NumberInput label="Pass mark for its quizzes" description={module.lessons.some((lesson) => lesson.isQuiz) ? 'Learners must reach this in every quiz to finish the module' : 'There is no quiz here yet, so finishing every lesson finishes the module'} units="%" min={1} max={100} isIntegerOnly width="220px" value={values.passPercent} onChange={(passPercent) => set({ passPercent })} status={status('passPercent')} />
          <TextInput label="Web address" description={`/dashboard/learning/module/${values.slug}. Changing it breaks links people have saved.`} width="100%" value={values.slug} onChange={(slug) => set({ slug })} status={status('slug')} />
        </section>
      </form>
      <SaveBar editor={editor} isLive={!module.isDraft} />
    </>
  );
}
