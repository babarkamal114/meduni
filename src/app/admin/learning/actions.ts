'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { freeSlug, nextPosition, saveError } from '@/lib/admin/slugs';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getAdminCourse } from '@/lib/data/admin';
import { setDraft } from '@/lib/data/drafts';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  caseSchema,
  courseSchema,
  formatZodFieldErrors,
  lessonSchema,
  moduleSchema,
  questionError,
  type CaseInput,
  type CourseInput,
  type LessonInput,
  type ModuleInput,
} from '@/lib/validations/admin';
import type { AdminActionResult } from '@/types/actions';
import type { ZodError } from 'zod';

const refresh = (): void => revalidatePath('/', 'layout');

function invalid(error: ZodError): AdminActionResult {
  return { success: false, error: questionError(error) ?? 'Some details need fixing.', fieldErrors: formatZodFieldErrors(error) };
}

/** Adds a row as a draft. The id goes on the draft list first, so it is never briefly public. */
async function insertDraft(table: string, row: Record<string, unknown>): Promise<AdminActionResult> {
  const id = randomUUID();
  const hidden = await setDraft([id], true);
  if (hidden.error) return saveError({ message: hidden.error });
  const { error } = await (createAdminClient() as any).from(table).insert({ id, ...row });
  if (error) {
    await setDraft([id], false);
    return saveError(error);
  }
  return { success: true, id };
}

export async function saveCourse(id: string | null, input: CourseInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = courseSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { title, slug, description, coverUrl, lockMode } = parsed.data;
  const row = { title, description: description || null, cover_url: coverUrl || null, lock_mode: lockMode };
  if (!id) {
    const made = await insertDraft('learning_courses', { ...row, slug: await freeSlug('learning_courses', title), sort_order: await nextPosition('learning_courses') });
    refresh();
    return made;
  }
  const { error } = await (createAdminClient() as any)
    .from('learning_courses')
    .update({ ...row, ...(slug && { slug }) })
    .eq('id', id);
  if (error) return saveError(error);
  refresh();
  return { success: true, id };
}

/** Adds a module to a course from just its title. */
export async function addModule(courseId: string, title: string): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = moduleSchema.safeParse({ title, slug: '', description: '', passPercent: 80 });
  if (!parsed.success) return invalid(parsed.error);
  const made = await insertDraft('learning_modules', {
    course_id: courseId,
    title: parsed.data.title,
    slug: await freeSlug('learning_modules', parsed.data.title),
    pass_threshold_percent: 80,
    sort_order: await nextPosition('learning_modules', (query) => query.eq('course_id', courseId)),
  });
  refresh();
  return made;
}

/** Puts a module at the end of a course, or a lesson at the end of a module. */
export async function moveTo(kind: 'module' | 'lesson', id: string, parentId: string): Promise<AdminActionResult> {
  await requireAdmin();
  const [table, column] = kind === 'module' ? ['learning_modules', 'course_id'] : ['learning_lessons', 'module_id'];
  const { error } = await (createAdminClient() as any)
    .from(table)
    .update({ [column]: parentId, sort_order: await nextPosition(table, (query) => query.eq(column, parentId)) })
    .eq('id', id);
  if (error) return saveError(error);
  refresh();
  return { success: true };
}

/** Publishes a course together with every module and lesson in it. */
export async function publishCourse(id: string): Promise<AdminActionResult> {
  const course = await getAdminCourse(id);
  if (!course) return { success: false, error: 'This course has been deleted.' };
  const unfinished = course.modules.flatMap((module) => module.lessons.filter((lesson) => lesson.isDraft && lesson.issues.length > 0));
  const skip = new Set(unfinished.map((lesson) => lesson.id));
  const ids = [id, ...course.modules.flatMap((module) => [module.id, ...module.lessons.map((lesson) => lesson.id)])].filter((entry) => !skip.has(entry));
  const { error } = await setDraft(ids, false);
  if (error) return saveError({ message: error });
  refresh();
  return {
    success: true,
    notice: skip.size ? `Published, except ${skip.size} unfinished ${skip.size === 1 ? 'lesson' : 'lessons'} that stayed in drafts.` : 'Published. Learners can see the whole course now.',
  };
}

export async function saveModule(id: string, input: ModuleInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = moduleSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { title, slug, description, passPercent } = parsed.data;
  const row = { title, description: description || null, pass_threshold_percent: passPercent };
  const { error } = await (createAdminClient() as any)
    .from('learning_modules')
    .update({ ...row, ...(slug && { slug }) })
    .eq('id', id);
  if (error) return saveError(error);
  refresh();
  return { success: true, id };
}

export async function saveLesson(moduleId: string, id: string | null, input: LessonInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = lessonSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const values = parsed.data;
  if (values.isQuiz && values.questions.length === 0) return { success: false, error: 'Add at least one question.' };
  const row = {
    title: values.title,
    lesson_type: values.isQuiz ? 'quiz' : 'content',
    duration: values.minutes ? `${values.minutes} min` : null,
    body: values.body || null,
    has_video: !values.isQuiz && Boolean(values.videoUrl),
    video_url: values.isQuiz ? null : values.videoUrl || null,
    video_duration: !values.isQuiz && values.videoUrl && values.videoMinutes ? `${values.videoMinutes} min` : null,
    quiz_questions: values.isQuiz ? values.questions : null,
  };
  if (!id) {
    const made = await insertDraft('learning_lessons', {
      ...row,
      module_id: moduleId,
      sort_order: await nextPosition('learning_lessons', (query) => query.eq('module_id', moduleId)),
    });
    refresh();
    return made;
  }
  const { error } = await (createAdminClient() as any).from('learning_lessons').update(row).eq('id', id);
  if (error) return saveError(error);
  refresh();
  return { success: true, id };
}

export async function duplicateLesson(id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const { data } = await (createAdminClient() as any).from('learning_lessons').select('*').eq('id', id).maybeSingle();
  if (!data) return { success: false, error: 'This lesson has been deleted.' };
  const { id: _id, created_at: _created, updated_at: _updated, ...row } = data as Record<string, unknown>;
  void [_id, _created, _updated];
  const made = await insertDraft('learning_lessons', {
    ...row,
    title: `${row.title} (copy)`,
    sort_order: await nextPosition('learning_lessons', (query) => query.eq('module_id', row.module_id)),
  });
  refresh();
  return made;
}

type CaseValues = ReturnType<typeof caseSchema.parse>;

/** Says what is wrong with the steps, or nothing when a learner could play them through. */
function stepProblem(steps: CaseValues['steps']): string | null {
  const keys = new Set(steps.map((step) => step.key));
  for (const [index, step] of steps.entries()) {
    const name = `Step ${index + 1}`;
    if (!step.title) return `${name} has no title.`;
    const choices = step.choices.filter((choice) => choice.label);
    if (choices.length === 0) return `${name} has no choices, so learners would be stuck there.`;
    if (choices.some((choice) => choice.next !== 'outcome' && !keys.has(choice.next))) return `${name} has a choice that leads to a deleted step.`;
    if (choices.some((choice) => choice.next === step.key)) return `${name} has a choice that leads back to itself.`;
  }
  return null;
}

export async function saveCase(id: string | null, input: CaseInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = caseSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const values = parsed.data;
  const problem = stepProblem(values.steps);
  if (problem) return { success: false, error: problem };

  const db = createAdminClient() as any;
  const row = {
    title: values.title,
    description: values.description || null,
    cover_image_url: values.coverImageUrl || null,
    specialty: values.specialty || null,
    difficulty: values.difficulty,
    estimated_time: values.estimatedTime || null,
    outcome_title: values.outcomeTitle || null,
    outcome_body: values.outcomeBody || null,
    outcome_image_url: values.outcomeImageUrl || null,
    pass_threshold_percent: values.passPercent,
    quiz_questions: values.questions.length ? values.questions : null,
  };
  let caseId = id;
  if (caseId) {
    const { error } = await db
      .from('learning_case_studies')
      .update({ ...row, ...(values.slug && { slug: values.slug }) })
      .eq('id', caseId);
    if (error) return saveError(error);
  } else {
    const made = await insertDraft('learning_case_studies', {
      ...row,
      slug: await freeSlug('learning_case_studies', values.title),
      sort_order: await nextPosition('learning_case_studies'),
    });
    if (!made.success) return made;
    caseId = made.id!;
  }

  // Write the new steps before removing the old ones, so a failure never loses the case.
  const { data: old } = await db.from('learning_case_study_steps').select('id').eq('case_study_id', caseId);
  const steps = values.steps.map((step, index) => ({
    id: randomUUID(),
    case_study_id: caseId,
    step_key: step.key,
    title: step.title,
    narrative: step.narrative || null,
    image_url: step.imageUrl || null,
    image_alt: step.imageAlt || null,
    sort_order: index,
  }));
  const choices = values.steps.flatMap((step, index) =>
    step.choices
      .filter((choice) => choice.label)
      .map((choice, position) => ({ step_id: steps[index].id, label: choice.label, next_step_key: choice.next, correct: choice.correct, sort_order: position }))
  );
  if (steps.length) {
    const added = await db.from('learning_case_study_steps').insert(steps);
    const linked = added.error ? added : await db.from('learning_case_study_choices').insert(choices);
    if (linked.error) {
      await db.from('learning_case_study_steps').delete().in('id', steps.map((step) => step.id));
      return saveError(linked.error);
    }
  }
  const oldIds = ((old ?? []) as { id: string }[]).map((step) => step.id);
  if (oldIds.length) {
    const { error } = await db.from('learning_case_study_steps').delete().in('id', oldIds);
    if (error) return saveError(error);
  }
  refresh();
  return { success: true, id: caseId };
}
