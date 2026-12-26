'use client';

import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { saveMaterial } from '@/app/admin/content/actions';
import type { ContentItem, ContentQuizItem } from '@/lib/data/learning';
import type { MaterialInput } from '@/lib/validations/admin';
import { QuizBuilder, toEditable, toSaved } from './quiz-builder';
import { SaveBar } from './save-bar';
import { UploadField } from './upload-field';
import { useEditor } from './use-editor';

export function MaterialForm({ item, children }: { item?: ContentItem | ContentQuizItem; children?: React.ReactNode }): React.ReactElement {
  const editor = useEditor<MaterialInput>({
    initial: {
      type: item?.type ?? 'pdf',
      title: item?.title ?? '',
      description: item?.description ?? '',
      meta: item?.meta ?? '',
      estimatedTime: item?.estimatedTime ?? '',
      fileUrl: (item?.type === 'video' ? item.videoUrl : item?.downloadUrl) ?? '',
      questions: toEditable(item && 'questions' in item ? item.questions : []),
    },
    save: (values) => saveMaterial(item?.id ?? null, { ...values, questions: values.type === 'quiz' ? toSaved(values.questions as ReturnType<typeof toEditable>) : [] }),
    createdHref: item ? undefined : (id) => `/admin/content/${id}/edit`,
  });
  const { values, set, status } = editor;

  return (
    <>
      <div className="adm-editor">
        <form
          className="adm-form"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void editor.submit();
          }}
        >
          <section>
            <SegmentedControl label="Type" value={values.type} onChange={(type) => set({ type: type as MaterialInput['type'], ...(values.fileUrl && { fileUrl: '' }) })}>
              <SegmentedControlItem value="pdf" label="PDF" />
              <SegmentedControlItem value="video" label="Video" />
              <SegmentedControlItem value="quiz" label="Quiz" />
            </SegmentedControl>
            <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
            <TextArea label="Description" isOptional rows={3} width="100%" value={values.description} onChange={(description) => set({ description })} status={status('description')} />
            <div className="adm-pair">
              <TextInput label="Label" description="A short note, such as “2 pages”" width="100%" value={values.meta} onChange={(meta) => set({ meta })} status={status('meta')} />
              <TextInput label="Time it takes" placeholder="5 min" width="100%" value={values.estimatedTime} onChange={(estimatedTime) => set({ estimatedTime })} status={status('estimatedTime')} />
            </div>
          </section>
          {values.type === 'quiz' ? (
            <section>
              <h2>Questions</h2>
              <p className="app-meta">Learners pass a weekly quiz by getting every question right.</p>
              <QuizBuilder questions={values.questions as ReturnType<typeof toEditable>} onChange={(questions) => set({ questions })} />
            </section>
          ) : (
            <section>
              <UploadField kind={values.type} label={values.type === 'pdf' ? 'PDF file' : 'Video'} value={values.fileUrl} onChange={(fileUrl) => set({ fileUrl })} status={status('fileUrl')} />
            </section>
          )}
        </form>
        <aside>{children}</aside>
      </div>
      <SaveBar editor={editor} />
    </>
  );
}
