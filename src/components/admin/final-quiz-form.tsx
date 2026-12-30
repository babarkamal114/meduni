'use client';

import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Switch } from '@astryxdesign/core/Switch';
import { saveFinalQuiz } from '@/app/admin/learning/actions';
import type { AdminCourse } from '@/lib/data/admin';
import type { FinalQuizInput } from '@/lib/validations/admin';
import { emptyQuestion, QuizBuilder, toEditable, toSaved } from './quiz-builder';
import { RichEditor } from './rich-editor';
import { SaveBar } from './save-bar';
import { useEditor } from './use-editor';

/** One blank question to start with. */
const FIRST = { ...emptyQuestion(), id: 'first', options: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: '', correct: false })) };

/** The quiz at the end of a course. */
export function FinalQuizForm({ course }: { course: AdminCourse }): React.ReactElement {
  const quiz = course.finalQuiz;
  const editor = useEditor<FinalQuizInput>({
    initial: { intro: quiz?.intro ?? '', passPercent: quiz?.passPercent ?? 80, isLive: quiz?.isLive ?? false, questions: toEditable(quiz?.questions) },
    save: (values) => saveFinalQuiz(course.id, { ...values, questions: toSaved(values.questions as ReturnType<typeof toEditable>) }),
  });
  const { values, set, status } = editor;
  const questions = values.questions as ReturnType<typeof toEditable>;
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
          <h2>Final quiz</h2>
          <p className="adm-hint-line">It opens once a learner has finished every module. Passing it gives them the certificate for this course.</p>
          <Switch
            label="Open to learners"
            description="Leave this off while you are still writing. No one can earn the certificate until it is on."
            labelPosition="start"
            labelSpacing="spread"
            width="100%"
            value={values.isLive}
            onChange={(isLive) => set({ isLive })}
          />
          <NumberInput label="Pass mark" units="%" min={1} max={100} isIntegerOnly width="220px" value={values.passPercent} onChange={(passPercent) => set({ passPercent })} status={status('passPercent')} />
        </section>
        <section>
          <RichEditor size="short" label="Introduction" placeholder="Optional. Shown before the quiz starts." value={values.intro} onChange={(intro) => set({ intro })} />
          <h2>Questions</h2>
          <QuizBuilder questions={questions.length || quiz ? questions : [FIRST]} onChange={(next) => set({ questions: next })} />
        </section>
      </form>
      <SaveBar editor={editor} isLive={Boolean(quiz?.isLive) && !course.isDraft} />
    </>
  );
}
