'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { freeSlug, nextPosition, saveError } from '@/lib/admin/slugs';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getAdminCourse, listCourses, listModules, type AdminLesson } from '@/lib/data/admin';
import { readCourses } from '@/lib/data/courses';
import { enrol, isNotThere, listEnrolments } from '@/lib/data/enrolments';
import { readFinalQuizzes } from '@/lib/data/final-quiz';
import { profileByEmail } from '@/lib/data/profiles';
import { sendCourse } from '@/lib/email/workflows';
import { getDraftIds, setDraft } from '@/lib/data/drafts';
import { createAdminClient } from '@/lib/supabase/admin';
import { isBlank } from '@/lib/content/document';
import {
  caseSchema,
  courseSchema,
  draftFinalQuizSchema,
  draftLessonSchema,
  finalQuizSchema,
  formatZodFieldErrors,
  lessonSchema,
  moduleSchema,
  questionError,
  type CaseInput,
  type CourseInput,
  type FinalQuizInput,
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
  const { title, slug, description, coverUrl, lockMode, isPaid, price } = parsed.data;
  const pence = isPaid && price ? Math.round(price * 100) : 0;
  const before = id ? (await readCourses())?.find((course) => course.id === id) : undefined;
  // The column is only there once the paid courses migration has been run, so leave it alone until it matters.
  const isRepriced = pence !== (before?.price_pence ?? 0);
  const row = { title, description: description || null, cover_url: coverUrl || null, lock_mode: lockMode, ...(isRepriced && { price_pence: pence }) };
  if (isRepriced && pence) {
    const { error } = await (createAdminClient() as any).from('learning_courses').select('price_pence').limit(1);
    if (error) return isNotThere(error) ? { success: false, error: PAID_SETUP, fieldErrors: { price: [PAID_SETUP] } } : saveError(error);
  }
  let kept = 0;
  if (id && pence && !before?.price_pence) {
    const result = await keepLearners(id);
    if (result.error !== null) return saveError({ message: result.error });
    kept = result.kept;
  }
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
  return { success: true, id, notice: kept ? `Saved. ${kept} ${kept === 1 ? 'person who had already started keeps' : 'people who had already started keep'} it for free.` : undefined };
}

const PAID_SETUP = 'Paid courses need one more step in Supabase. Run supabase/migrations/20261230150000_paid_courses.sql in the SQL editor, then save again.';

/** Before a free course gets a price, gives it to everyone who has finished a lesson in it. */
async function keepLearners(courseId: string): Promise<{ error: string | null; kept: number }> {
  const db = createAdminClient() as any;
  const lessons = (await getAdminCourse(courseId))?.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)) ?? [];
  const people = new Set<string>();
  for (let at = 0; at < lessons.length; at += 50) {
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from('user_lesson_completions').select('user_id').in('lesson_id', lessons.slice(at, at + 50)).order('user_id').order('lesson_id').range(from, from + 999);
      if (error) return { error: error.message, kept: 0 };
      (data as { user_id: string }[]).forEach((entry) => people.add(entry.user_id));
      if (data.length < 1000) break;
    }
  }
  let kept = 0;
  for (const userId of people) {
    const { error, isNew } = await enrol(userId, courseId);
    if (error) return { error, kept };
    if (isNew) kept += 1;
  }
  return { error: null, kept };
}

const FINAL_SETUP = 'The final quiz needs one more step in Supabase. Run supabase/migrations/20261230190000_final_quiz_and_course_certificates.sql in the SQL editor, then save again.';

/** Saves the quiz at the end of a course. It can be half written until it is opened to learners. */
export async function saveFinalQuiz(courseId: string, input: FinalQuizInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = (input.isLive ? finalQuizSchema : draftFinalQuizSchema).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { intro, passPercent, isLive, questions } = parsed.data;
  const { error } = await (createAdminClient() as any)
    .from('course_final_quizzes')
    .upsert({ course_id: courseId, intro: intro || null, pass_percent: passPercent, is_live: isLive, questions, updated_at: new Date().toISOString() }, { onConflict: 'course_id' });
  if (error) return isNotThere(error) ? { success: false, error: FINAL_SETUP } : saveError(error);
  refresh();
  return { success: true, id: courseId };
}

/** Why a course cannot be deleted, or null when it can. */
async function soldTo(id: string): Promise<string | null> {
  const sold = (await listEnrolments(id)).filter((entry) => entry.stripe_payment_intent_id).length;
  return sold ? `${sold} ${sold === 1 ? 'person has' : 'people have'} paid for this course, so it cannot be deleted. Move it to drafts instead. They keep it, and nobody new can buy it.` : null;
}

/** Opens a course to someone without payment. */
export async function giveCourse(courseId: string, email: string): Promise<AdminActionResult> {
  await requireAdmin();
  const address = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return { success: false, error: 'Enter a full email address.' };
  const person = await profileByEmail(address);
  if (!person) return { success: false, error: 'Nobody has signed up with that email. Ask them to create an account first.' };
  const { error, isNew } = await enrol(person.id, courseId);
  if (error) return saveError({ message: error });
  if (!isNew) return { success: false, error: 'They already have this course.' };
  after(() => sendCourse(person.id, courseId));
  refresh();
  return { success: true };
}

export async function removeFromCourse(enrolmentId: string): Promise<AdminActionResult> {
  await requireAdmin();
  const { error } = await (createAdminClient() as any).from('course_enrolments').delete().eq('id', enrolmentId);
  if (error) return saveError(error);
  refresh();
  return { success: true };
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

/**
 * Publishes something with what is inside it, and with the drafts above it when asked.
 * Unfinished lessons, and modules with nothing ready in them, stay in drafts.
 */
export async function publishTree(kind: 'course' | 'module' | 'lesson', id: string, above = false): Promise<AdminActionResult> {
  await requireAdmin();
  const [modules, { courses }] = await Promise.all([listModules(), listCourses()]);
  const isReady = (lesson: AdminLesson): boolean => !lesson.issues.length;
  const holder = kind === 'lesson' ? modules.find((module) => module.lessons.some((lesson) => lesson.id === id)) : modules.find((module) => module.id === id);
  const course = courses?.find((item) => item.id === (kind === 'course' ? id : holder?.courseId));
  if (kind === 'course' ? !course : !holder) return { success: false, error: 'This has been deleted.' };

  const inside = kind === 'course' ? course!.modules : kind === 'module' ? [holder!] : [];
  const ready = inside.filter((module) => module.lessons.some(isReady));
  const ids = ready.flatMap((module) => [module.id, ...module.lessons.filter(isReady).map((lesson) => lesson.id)]);
  if (kind === 'lesson') {
    const lesson = holder!.lessons.find((item) => item.id === id)!;
    if (!isReady(lesson)) return { success: false, error: `Finish this lesson first. ${lesson.issues[0]}.` };
    ids.push(id);
  }
  if (!ids.length) return { success: false, error: 'There is nothing to publish yet. Finish at least one lesson first.' };
  if (kind === 'course') ids.push(id);
  if (above) ids.push(...(holder ? [holder.id] : []), ...(course ? [course.id] : []));

  const drafts = await getDraftIds();
  if (!ids.some((entry) => drafts.has(entry))) return { success: false, error: 'The drafts left inside are not finished yet, so there is nothing to publish.' };
  const { error } = await setDraft(ids, false);
  if (error) return saveError({ message: error });
  refresh();
  const done = new Set(ids);
  const left = inside.flatMap((module) => module.lessons).filter((lesson) => lesson.isDraft && !done.has(lesson.id)).length;
  const empty = inside.filter((module) => !module.lessons.length).length;
  const kept = [left && `${left} unfinished ${left === 1 ? 'lesson' : 'lessons'}`, empty && `${empty} empty ${empty === 1 ? 'module' : 'modules'}`].filter(Boolean).join(' and ');
  return { success: true, notice: kept ? `Published. Still in drafts: ${kept}.` : undefined };
}

/** Copies a module with its lessons, or a course with everything in it. Every copy starts as a draft. */
export async function duplicateTree(kind: 'course' | 'module', id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const db = createAdminClient() as any;
  const read = async (table: string, column: string, value: string): Promise<Record<string, unknown>[]> => (await db.from(table).select('*').eq(column, value).order('sort_order').order('created_at')).data ?? [];
  const table = kind === 'course' ? 'learning_courses' : 'learning_modules';
  const [source] = await read(table, 'id', id);
  if (!source) return { success: false, error: 'This has been deleted.' };
  const modules = kind === 'course' ? await read('learning_modules', 'course_id', id) : [source];
  const made: string[] = [];
  /** A row without what belongs to the original. */
  const fresh = (row: Record<string, unknown>, change: Record<string, unknown>): Record<string, unknown> => {
    const { created_at: _created, updated_at: _updated, ...rest } = row;
    void [_created, _updated];
    return { ...rest, id: randomUUID(), ...change };
  };
  const add = async (into: string, rows: Record<string, unknown>[]): Promise<void> => {
    if (!rows.length) return;
    const ids = rows.map((row) => String(row.id));
    made.push(...ids);
    const hidden = await setDraft(ids, true);
    if (hidden.error) throw new Error(hidden.error);
    const { error } = await db.from(into).insert(rows);
    if (error) throw new Error(error.message);
  };
  const newModules: string[] = [];
  let copy: Record<string, unknown> | null = null;
  try {
    const title = `${source.title} (copy)`.slice(0, 200);
    if (kind === 'course') {
      copy = fresh(source, { title, slug: await freeSlug(table, title), sort_order: await nextPosition(table) });
      await add(table, [copy]);
      const final = (await readFinalQuizzes())?.get(id);
      if (final) {
        const { error } = await db.from('course_final_quizzes').insert({ course_id: copy.id, intro: final.intro || null, questions: final.questions, pass_percent: final.passPercent, is_live: final.isLive });
        if (error) throw new Error(error.message);
      }
    }
    for (const module of modules) {
      const name = kind === 'course' ? String(module.title) : title;
      const place = kind === 'course' ? { course_id: copy!.id } : { sort_order: await nextPosition(table, (query) => (module.course_id ? query.eq('course_id', module.course_id) : query)) };
      const row = fresh(module, { title: name, slug: await freeSlug('learning_modules', name), ...place });
      newModules.push(String(row.id));
      await add('learning_modules', [row]);
      await add('learning_lessons', (await read('learning_lessons', 'module_id', String(module.id))).map((lesson) => fresh(lesson, { module_id: row.id })));
      copy ??= row;
    }
  } catch (error) {
    // Take back whatever was copied, so half a course is never left behind.
    if (newModules.length) await db.from('learning_modules').delete().in('id', newModules);
    if (kind === 'course' && copy) await db.from(table).delete().eq('id', copy.id);
    await setDraft(made, false);
    refresh();
    console.error('[admin] copy failed:', error);
    return { success: false, error: 'It could not be copied. Nothing was changed.' };
  }
  refresh();
  return { success: true, id: String(copy!.id) };
}

/** Deletes a course together with its modules and lessons. */
export async function deleteCourseAndContents(id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const course = await getAdminCourse(id);
  if (!course) return { success: false, error: 'This course has already been deleted.' };
  const reason = await soldTo(id);
  if (reason) return { success: false, error: reason };
  const db = createAdminClient() as any;
  const modules = course.modules.map((module) => module.id);
  if (modules.length) {
    const { error } = await db.from('learning_modules').delete().in('id', modules);
    if (error) return { success: false, error: 'It could not be deleted. Try again.' };
  }
  const { error } = await db.from('learning_courses').delete().eq('id', id);
  if (error) return { success: false, error: 'Its modules were deleted, but the course was not. Try again.' };
  await setDraft([id, ...modules, ...course.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id))], false);
  refresh();
  return { success: true };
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
  // A draft can be saved half done. Once it is live, learners must never meet an unfinished one.
  const isLive = Boolean(id) && !(await getDraftIds()).has(id!);
  const parsed = (isLive ? lessonSchema : draftLessonSchema).safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const values = parsed.data;
  if (isLive && (values.isQuiz ? !values.questions.length : isBlank(values.body) && !values.videoUrl)) {
    return { success: false, error: `This is live, so it needs ${values.isQuiz ? 'at least one question' : 'some text or a video'}. To empty it, move it to drafts first.` };
  }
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
