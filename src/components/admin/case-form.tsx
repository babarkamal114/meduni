'use client';

import { Button } from '@astryxdesign/core/Button';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { saveCase } from '@/app/admin/learning/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { CaseStudyItem } from '@/lib/data/learning';
import type { CaseInput } from '@/lib/validations/admin';
import { CaseMap } from './case-map';
import { QuizBuilder, toEditable, toSaved } from './quiz-builder';
import { SaveBar } from './save-bar';
import { UploadField } from './upload-field';
import { useEditor } from './use-editor';

type Step = CaseInput['steps'][number];

const newStep = (): Step => ({
  key: `step-${Math.random().toString(36).slice(2, 9)}`,
  title: '',
  narrative: '',
  imageUrl: '',
  imageAlt: '',
  choices: [
    { label: '', next: 'outcome', correct: true },
    { label: '', next: 'outcome', correct: false },
  ],
});

function startValues(item?: CaseStudyItem): CaseInput {
  return {
    title: item?.title ?? '',
    slug: item?.slug ?? '',
    description: item?.description ?? '',
    coverImageUrl: item?.coverImageUrl ?? '',
    specialty: item?.specialty ?? '',
    difficulty: item?.difficulty ?? 'intermediate',
    estimatedTime: item?.estimatedTime ?? '',
    outcomeTitle: item?.outcome.title === 'Complete' && !item.outcome.body ? '' : (item?.outcome.title ?? ''),
    outcomeBody: item?.outcome.body ?? '',
    outcomeImageUrl: item?.outcome.imageUrl ?? '',
    passPercent: item?.passThresholdPercent ?? 80,
    questions: toEditable(item?.questions),
    steps: (item?.steps ?? []).map((step) => ({
      key: step.id,
      title: step.title,
      narrative: step.narrative,
      imageUrl: step.imageUrl ?? '',
      imageAlt: step.imageAlt ?? '',
      choices: step.choices.map((choice) => ({ label: choice.label, next: choice.nextStepId, correct: choice.correct ?? false })),
    })),
  };
}

const show = (key: string): void => {
  const target = document.getElementById(`step-card-${key}`);
  target?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  target?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
};

export function CaseForm({ item, children }: { item?: CaseStudyItem; children?: React.ReactNode }): React.ReactElement {
  const editor = useEditor<CaseInput>({
    initial: startValues(item),
    save: (values) => saveCase(item?.id ?? null, { ...values, questions: toSaved(values.questions as ReturnType<typeof toEditable>) }),
    createdHref: item ? undefined : (id) => `/admin/learning/case-studies/${id}/edit`,
  });
  const { values, set, status } = editor;
  const { steps } = values;
  const setSteps = (next: Step[]): void => set({ steps: next });
  const edit = (index: number, change: Partial<Step>): void => setSteps(steps.map((step, at) => (at === index ? { ...step, ...change } : step)));
  const editChoice = (index: number, position: number, change: Partial<Step['choices'][number]>): void =>
    edit(index, { choices: steps[index].choices.map((choice, at) => (at === position ? { ...choice, ...change } : choice)) });

  const addStep = (): void => {
    const step = newStep();
    // Choices that went straight to the outcome now pass through the new step.
    const last = steps.at(-1);
    setSteps([...steps.map((other) => (other === last ? { ...other, choices: other.choices.map((choice) => (choice.next === 'outcome' ? { ...choice, next: step.key } : choice)) } : other)), step]);
    requestAnimationFrame(() => show(step.key));
  };
  const removeStep = (index: number): void => {
    const gone = steps[index].key;
    const after = steps[index + 1]?.key ?? 'outcome';
    setSteps(
      steps
        .filter((_, at) => at !== index)
        .map((step) => ({ ...step, choices: step.choices.map((choice) => (choice.next === gone ? { ...choice, next: after === step.key ? 'outcome' : after } : choice)) }))
    );
  };
  const move = (index: number, by: number): void => {
    const next = [...steps];
    const [step] = next.splice(index, 1);
    next.splice(index + by, 0, step);
    setSteps(next);
  };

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
            <h2>About</h2>
            <TextInput label="Title" isRequired size="lg" width="100%" value={values.title} onChange={(title) => set({ title })} status={status('title')} />
            <TextArea label="Opening line" description="Who arrives, and what is wrong" rows={3} width="100%" value={values.description} onChange={(description) => set({ description })} status={status('description')} />
            <div className="adm-pair">
              <TextInput label="Specialty" width="100%" value={values.specialty} onChange={(specialty) => set({ specialty })} />
              <Selector
                label="Difficulty"
                width="100%"
                value={values.difficulty}
                onChange={(value) => set({ difficulty: (value ?? 'intermediate') as CaseInput['difficulty'] })}
                options={[
                  { value: 'beginner', label: 'Beginner' },
                  { value: 'intermediate', label: 'Intermediate' },
                  { value: 'advanced', label: 'Advanced' },
                ]}
              />
              <TextInput label="Time it takes" placeholder="15 min" width="100%" value={values.estimatedTime} onChange={(estimatedTime) => set({ estimatedTime })} />
            </div>
            <UploadField kind="picture" label="Cover picture" value={values.coverImageUrl} onChange={(coverImageUrl) => set({ coverImageUrl })} status={status('coverImageUrl')} />
            {item ? <TextInput label="Short name" description="Used to tell cases apart. Lowercase letters, numbers and hyphens." width="100%" value={values.slug} onChange={(slug) => set({ slug })} status={status('slug')} /> : null}
          </section>

          <section>
            <h2>Steps</h2>
            <p className="app-meta">Each step describes the scene and asks for a decision. Every choice leads to another step or to the outcome.</p>
            <ol className="adm-steps">
              {steps.map((step, index) => (
                <li key={step.key} id={`step-card-${step.key}`}>
                  <div className="adm-quiz-head">
                    <h3>Step {index + 1}</h3>
                    <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move step ${index + 1} up`}>
                      <AppIcon name="up" size={20} />
                    </button>
                    <button type="button" onClick={() => move(index, 1)} disabled={index === steps.length - 1} aria-label={`Move step ${index + 1} down`}>
                      <AppIcon name="down" size={20} />
                    </button>
                    <button type="button" onClick={() => removeStep(index)} aria-label={`Delete step ${index + 1}`}>
                      <AppIcon name="bin" size={20} />
                    </button>
                  </div>
                  <TextInput label="Title" width="100%" value={step.title} onChange={(title) => edit(index, { title })} />
                  <TextArea label="What is happening" rows={4} width="100%" value={step.narrative} onChange={(narrative) => edit(index, { narrative })} />
                  <UploadField kind="picture" label="Picture" value={step.imageUrl} onChange={(imageUrl) => edit(index, { imageUrl })} />
                  {step.imageUrl ? <TextInput label="What the picture shows" description="Read out to people who cannot see it" width="100%" value={step.imageAlt} onChange={(imageAlt) => edit(index, { imageAlt })} /> : null}
                  <fieldset className="adm-choices">
                    <legend>Choices</legend>
                    {step.choices.map((choice, position) => (
                      <div key={position}>
                        <TextInput label={`Choice ${position + 1}`} isLabelHidden placeholder="What the learner could do" width="100%" value={choice.label} onChange={(label) => editChoice(index, position, { label })} />
                        <Selector
                          label={`Choice ${position + 1} leads to`}
                          isLabelHidden
                          width="100%"
                          value={choice.next}
                          onChange={(value) => editChoice(index, position, { next: value ?? 'outcome' })}
                          options={[
                            ...steps.flatMap((other, at) => (other.key === step.key ? [] : [{ value: other.key, label: `Then step ${at + 1}${other.title.trim() ? `: ${other.title}` : ''}` }])),
                            { value: 'outcome', label: 'Then the outcome' },
                          ]}
                        />
                        <label className="app-tick">
                          <input type="checkbox" checked={choice.correct} onChange={(event) => editChoice(index, position, { correct: event.target.checked })} />
                          Good decision
                        </label>
                        <button type="button" className="adm-more" aria-label={`Remove choice ${position + 1}`} onClick={() => edit(index, { choices: step.choices.filter((_, at) => at !== position) })}>
                          <AppIcon name="close" size={18} />
                        </button>
                      </div>
                    ))}
                    {step.choices.length < 6 ? <Button label="Add choice" variant="ghost" size="sm" onClick={() => edit(index, { choices: [...step.choices, { label: '', next: steps[index + 1]?.key ?? 'outcome', correct: false }] })} /> : null}
                  </fieldset>
                </li>
              ))}
            </ol>
            <Button label={steps.length ? 'Add step' : 'Add the first step'} variant="secondary" size="md" onClick={addStep} />
          </section>

          <section id="step-card-outcome">
            <h2>Outcome</h2>
            <TextInput label="Title" width="100%" value={values.outcomeTitle} onChange={(outcomeTitle) => set({ outcomeTitle })} status={status('outcomeTitle')} />
            <TextArea label="What happened, and why" rows={5} width="100%" value={values.outcomeBody} onChange={(outcomeBody) => set({ outcomeBody })} status={status('outcomeBody')} />
            <UploadField kind="picture" label="Picture" value={values.outcomeImageUrl} onChange={(outcomeImageUrl) => set({ outcomeImageUrl })} status={status('outcomeImageUrl')} />
          </section>

          <section>
            <h2>Quiz</h2>
            {values.questions.length ? <NumberInput label="Pass mark" units="%" min={1} max={100} isIntegerOnly width="220px" value={values.passPercent} onChange={(passPercent) => set({ passPercent })} status={status('passPercent')} /> : <p className="app-meta">Optional. Learners take it after the outcome.</p>}
            <QuizBuilder questions={values.questions as ReturnType<typeof toEditable>} onChange={(questions) => set({ questions })} />
          </section>
        </form>
        <aside>
          {children}
          {steps.length ? <CaseMap steps={steps} onPick={show} /> : null}
        </aside>
      </div>
      <SaveBar editor={editor} />
    </>
  );
}
