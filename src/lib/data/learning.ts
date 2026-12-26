import { createHash, randomBytes } from 'crypto';
import { cache } from 'react';
import type { Database } from '@/types/database';
import type { Json } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/admin';
import { getDraftIds, isHidden } from '@/lib/data/drafts';

export type LearningCardType = 'Module' | 'Case Study';

export interface LearningCardItem {
  id: string;
  type: LearningCardType;
  title: string;
  description: string;
  meta: string;
  progress: number;
  progressLabel: string;
  cta: 'Continue' | 'Start';
  ctaVariant?: 'primary' | 'secondary';
  href: string;
  certified?: boolean;
}

export interface LessonItem {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  body: string;
  hasVideo?: boolean;
  videoUrl?: string;
  videoDuration?: string;
  lessonType: 'content' | 'quiz';
  questions?: QuizQuestion[];
}

export interface ModuleItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  lessons: LessonItem[];
  progress: number;
  progressLabel: string;
  passThresholdPercent?: number;
}

export interface CaseStudyStep {
  id: string;
  title: string;
  narrative: string;
  imageUrl?: string;
  imageAlt?: string;
  choices: { id: string; label: string; nextStepId: string; correct?: boolean }[];
}

export type CaseStudyDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface CaseStudyItem {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverImageUrl?: string;
  estimatedTime?: string;
  difficulty: CaseStudyDifficulty;
  specialty?: string;
  steps: CaseStudyStep[];
  outcome: { title: string; body: string; imageUrl?: string };
  questions?: QuizQuestion[];
  passThresholdPercent: number;
}

export type ContentType = 'pdf' | 'quiz' | 'video';

export interface ContentItem {
  id: string;
  type: ContentType;
  title: string;
  description: string;
  meta: string;
  estimatedTime?: string;
  downloadUrl?: string;
  videoUrl?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: { id: string; label: string; correct: boolean }[];
  /** Shown to learners once they have passed. */
  explanation?: string;
}

export interface ContentQuizItem extends ContentItem {
  type: 'quiz';
  questions: QuizQuestion[];
}

type LearningModulesRow = Database['public']['Tables']['learning_modules']['Row'];
type LearningLessonsRow = Database['public']['Tables']['learning_lessons']['Row'];
type LearningCaseStudiesRow = Database['public']['Tables']['learning_case_studies']['Row'];
type LearningCaseStudyStepsRow = Database['public']['Tables']['learning_case_study_steps']['Row'];
type LearningCaseStudyChoicesRow = Database['public']['Tables']['learning_case_study_choices']['Row'];
type LearningContentItemsRow = Database['public']['Tables']['learning_content_items']['Row'];

type QuizQuestionRaw = { id?: string; question?: string; explanation?: string; options?: { id?: string; label?: string; correct?: boolean }[] };

function parseQuizQuestions(quizQuestions: Json | null): QuizQuestion[] | undefined {
  if (!quizQuestions) return undefined;
  const raw = quizQuestions as QuizQuestionRaw | QuizQuestionRaw[];
  const list = Array.isArray(raw) ? raw : [raw];
  if (list.length === 0) return undefined;
  return list.map((q, i) => ({
    id: q.id ?? `q${i}`,
    question: q.question ?? '',
    explanation: q.explanation || undefined,
    options: (q.options ?? []).map((o, j) => ({
      id: o.id ?? `o${j}`,
      label: o.label ?? '',
      correct: o.correct ?? false,
    })),
  }));
}

function lessonRowToItem(row: LearningLessonsRow, completed: boolean): LessonItem {
  const lessonType = (row.lesson_type === 'quiz' ? 'quiz' : 'content') as 'content' | 'quiz';
  const questions = lessonType === 'quiz' ? parseQuizQuestions(row.quiz_questions ?? null) : undefined;
  return {
    id: row.id,
    title: row.title,
    duration: row.duration ?? 'TBA',
    completed,
    body: row.body ?? '',
    hasVideo: row.has_video ?? false,
    videoUrl: row.video_url ?? undefined,
    videoDuration: row.video_duration ?? undefined,
    lessonType,
    questions,
  };
}

export async function getModules(): Promise<{ id: string; slug: string; title: string; description: string; lesson_count: number }[]> {
  const supabase = createAdminClient();
  const { data: modules, error: modError } = await supabase
    .from('learning_modules')
    .select('id, slug, title, description, sort_order')
    .order('sort_order', { ascending: true });

  if (modError || !modules?.length) return [];
  const drafts = await getDraftIds();

  const withCount = await Promise.all(
    (modules as LearningModulesRow[]).filter((mod) => !drafts.has(mod.id)).map(async (mod) => {
      const { count } = await supabase
        .from('learning_lessons')
        .select('*', { count: 'exact', head: true })
        .eq('module_id', mod.id);
      return {
        id: mod.id,
        slug: mod.slug,
        title: mod.title,
        description: mod.description ?? '',
        lesson_count: count ?? 0,
      };
    })
  );
  return withCount;
}

export async function getCompletedLessonIds(userId: string): Promise<Set<string>> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('user_lesson_completions')
    .select('lesson_id')
    .eq('user_id', userId);
  const set = new Set<string>();
  (data ?? []).forEach((r: { lesson_id: string }) => set.add(r.lesson_id));
  return set;
}

export async function getModuleBySlug(slug: string, userId?: string | null): Promise<ModuleItem | null> {
  const supabase = createAdminClient();
  const { data: mod, error: modError } = await supabase
    .from('learning_modules')
    .select('*')
    .eq('slug', slug)
    .single();

  if (modError || !mod) return null;
  if (await isHidden((mod as LearningModulesRow).id)) return null;

  const { data: lessons, error: lessError } = await supabase
    .from('learning_lessons')
    .select('*')
    .eq('module_id', (mod as LearningModulesRow).id)
    .order('sort_order', { ascending: true });

  if (lessError) return null;

  const completedSet = userId ? await getCompletedLessonIds(userId) : new Set<string>();
  const drafts = await getDraftIds();
  const lessonItems = (lessons as LearningLessonsRow[])
    .filter((l) => !drafts.has(l.id))
    .map((l) => lessonRowToItem(l, completedSet.has(l.id)));
  const completedCount = lessonItems.filter((l) => l.completed).length;
  const total = lessonItems.length;
  const progress = total > 0 ? Math.round((completedCount / total) * 100) : 0;

  const modRow = mod as LearningModulesRow;
  return {
    id: modRow.id,
    slug: modRow.slug,
    title: modRow.title,
    description: modRow.description ?? '',
    lessons: lessonItems,
    progress,
    progressLabel: total > 0 ? `${completedCount}/${total} lessons` : '0% complete',
    passThresholdPercent: modRow.pass_threshold_percent ?? 80,
  };
}

export async function getModuleById(id: string, userId?: string | null): Promise<ModuleItem | null> {
  const supabase = createAdminClient();
  const { data: mod, error: modError } = await supabase
    .from('learning_modules')
    .select('*')
    .eq('id', id)
    .single();

  if (modError || !mod) return null;
  return getModuleBySlug((mod as LearningModulesRow).slug, userId);
}

export async function getLessonById(lessonId: string, userId?: string | null): Promise<{ lesson: LessonItem; module: { id: string; slug: string; title: string } } | null> {
  const supabase = createAdminClient();
  const { data: lesson, error: lessError } = await supabase
    .from('learning_lessons')
    .select('*')
    .eq('id', lessonId)
    .single();

  if (lessError || !lesson) return null;

  const { data: mod, error: modError } = await supabase
    .from('learning_modules')
    .select('id, slug, title')
    .eq('id', (lesson as LearningLessonsRow).module_id)
    .single();

  if (modError || !mod) return null;

  const completedSet = userId ? await getCompletedLessonIds(userId) : new Set<string>();
  const modRow = mod as LearningModulesRow;
  return {
    lesson: lessonRowToItem(lesson as LearningLessonsRow, completedSet.has(lessonId)),
    module: { id: modRow.id, slug: modRow.slug, title: modRow.title },
  };
}

export async function getLesson(moduleSlug: string, lessonId: string, userId?: string | null): Promise<{ lesson: LessonItem; module: ModuleItem } | null> {
  const moduleData = await getModuleBySlug(moduleSlug, userId);
  if (!moduleData) return null;
  const lesson = moduleData.lessons.find((l) => l.id === lessonId);
  if (lesson) return { lesson, module: moduleData };
  // An admin previewing a lesson that is still a draft.
  if (!(await getDraftIds()).has(lessonId) || (await isHidden(lessonId))) return null;
  const draft = await getLessonById(lessonId, userId);
  if (!draft || draft.module.id !== moduleData.id) return null;
  return { lesson: draft.lesson, module: { ...moduleData, lessons: [...moduleData.lessons, draft.lesson] } };
}

export async function getCaseStudies(): Promise<{ id: string; slug: string; title: string; description: string }[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('learning_case_studies')
    .select('id, slug, title, description')
    .order('sort_order', { ascending: true });

  if (error || !data) return [];
  const drafts = await getDraftIds();
  return (data as { id: string; slug: string; title: string; description: string }[]).filter((row) => !drafts.has(row.id));
}

export async function getCaseStudyById(id: string): Promise<CaseStudyItem | null> {
  const supabase = createAdminClient();
  const { data: cs, error: csError } = await supabase
    .from('learning_case_studies')
    .select('*')
    .eq('id', id)
    .single();

  if (csError || !cs || (await isHidden(id))) return null;

  const { data: steps, error: stepsError } = await supabase
    .from('learning_case_study_steps')
    .select('*')
    .eq('case_study_id', (cs as LearningCaseStudiesRow).id)
    .order('sort_order', { ascending: true });

  if (stepsError) {
    console.error('[getCaseStudyById] steps query failed:', stepsError.message);
  }

  const stepRows = (steps ?? []) as LearningCaseStudyStepsRow[];
  const stepIds = stepRows.map((s) => s.id);

  let choices: LearningCaseStudyChoicesRow[] | null = [];
  if (stepIds.length > 0) {
    const { data, error: choicesError } = await supabase
      .from('learning_case_study_choices')
      .select('*')
      .in('step_id', stepIds)
      .order('sort_order', { ascending: true });
    if (choicesError) {
      console.error('[getCaseStudyById] choices query failed:', choicesError.message);
    } else {
      choices = data as LearningCaseStudyChoicesRow[];
    }
  }

  const choicesByStep = new Map<string, LearningCaseStudyChoicesRow[]>();
  (choices ?? []).forEach((c: LearningCaseStudyChoicesRow) => {
    const list = choicesByStep.get(c.step_id) ?? [];
    list.push(c);
    choicesByStep.set(c.step_id, list);
  });

  const stepsWithChoices: CaseStudyStep[] = stepRows.map((s) => ({
    id: s.step_key,
    title: s.title,
    narrative: s.narrative ?? '',
    imageUrl: s.image_url ?? undefined,
    imageAlt: s.image_alt ?? undefined,
    choices: (choicesByStep.get(s.id) ?? []).map((c) => ({
      id: c.id,
      label: c.label,
      nextStepId: c.next_step_key,
      correct: c.correct ?? undefined,
    })),
  }));

  const row = cs as LearningCaseStudiesRow;
  const questions = parseQuizQuestions(row.quiz_questions ?? null);
  const difficulty = row.difficulty === 'beginner' || row.difficulty === 'advanced'
    ? row.difficulty
    : 'intermediate';
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description ?? '',
    coverImageUrl: row.cover_image_url ?? undefined,
    estimatedTime: row.estimated_time ?? undefined,
    difficulty,
    specialty: row.specialty ?? undefined,
    steps: stepsWithChoices,
    outcome: {
      title: row.outcome_title ?? 'Complete',
      body: row.outcome_body ?? '',
      imageUrl: row.outcome_image_url ?? undefined,
    },
    questions,
    passThresholdPercent: row.pass_threshold_percent ?? 80,
  };
}

export async function getCaseStudyBySlug(slug: string): Promise<CaseStudyItem | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('learning_case_studies')
    .select('id')
    .eq('slug', slug)
    .single();

  if (error || !data) return null;
  return getCaseStudyById((data as { id: string }).id);
}

export async function getContentItems(): Promise<(ContentItem | ContentQuizItem)[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('learning_content_items')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data) return [];
  const drafts = await getDraftIds();
  return (data as LearningContentItemsRow[]).filter((row) => !drafts.has(row.id)).map(contentRowToItem);
}

export async function getContentById(id: string): Promise<ContentItem | ContentQuizItem | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('learning_content_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data || (await isHidden(id))) return null;
  return contentRowToItem(data as LearningContentItemsRow);
}

function contentRowToItem(row: LearningContentItemsRow): ContentItem | ContentQuizItem {
  const base: ContentItem = {
    id: row.id,
    type: row.type as ContentType,
    title: row.title,
    description: row.description ?? '',
    meta: row.meta ?? '',
    estimatedTime: row.estimated_time ?? undefined,
    downloadUrl: row.download_url ?? undefined,
    videoUrl: row.video_url ?? undefined,
  };
  if (row.type === 'quiz' && row.quiz_questions && Array.isArray(row.quiz_questions)) {
    const questions = (row.quiz_questions as Json[]).map((q: any) => ({
      id: q.id ?? '',
      question: q.question ?? '',
      explanation: q.explanation || undefined,
      options: (q.options ?? []).map((o: any) => ({
        id: o.id ?? '',
        label: o.label ?? '',
        correct: !!o.correct,
      })),
    }));
    return { ...base, type: 'quiz', questions };
  }
  return base;
}

export async function getLearningCards(userId?: string | null): Promise<LearningCardItem[]> {
  const [modules, caseStudies, certifications] = await Promise.all([
    getModules(),
    getCaseStudies(),
    userId ? getUserCertifications(userId) : Promise.resolve([]),
  ]);
  const certifiedSet = new Set(certifications.map((c) => c.module_id));

  const cards: LearningCardItem[] = [];

  for (const mod of modules) {
    const full = await getModuleBySlug(mod.slug, userId);
    if (!full) continue;
    const completedCount = full.lessons.filter((l) => l.completed).length;
    const total = full.lessons.length;
    const progress = total > 0 ? Math.round((completedCount / total) * 100) : 0;
    cards.push({
      id: full.id,
      type: 'Module',
      title: full.title,
      description: full.description,
      meta: `${completedCount}/${total} lessons`,
      progress,
      progressLabel: total > 0 ? `${progress}% complete` : 'Not started',
      cta: progress > 0 ? 'Continue' : 'Start',
      ctaVariant: 'secondary',
      href: `/dashboard/learning/module/${full.slug}`,
      certified: certifiedSet.has(full.id),
    });
  }

  for (const cs of caseStudies) {
    cards.push({
      id: cs.id,
      type: 'Case Study',
      title: cs.title,
      description: cs.description,
      meta: 'New',
      progress: 0,
      progressLabel: 'Not started',
      cta: 'Start',
      ctaVariant: 'primary',
      href: `/dashboard/learning/case-study/${cs.id}`,
    });
  }

  return cards.sort((a, b) => (a.type === 'Module' ? -1 : 1) - (b.type === 'Module' ? -1 : 1));
}

export async function getWeeklyMaterials(): Promise<(ContentItem | ContentQuizItem)[]> {
  return getContentItems();
}

const CONTENT_QUIZ_PASS_PERCENT = 100;

export async function getContentQuizPassedIds(userId: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('user_content_quiz_attempts')
    .select('content_item_id')
    .eq('user_id', userId)
    .eq('passed', true);
  const set = new Set<string>();
  (data ?? []).forEach((r: { content_item_id: string }) => set.add(r.content_item_id));
  return set;
}

export async function recordContentQuizAttempt(
  userId: string,
  contentItemId: string,
  scorePercent: number
): Promise<{ error: string | null }> {
  const passed = scorePercent >= CONTENT_QUIZ_PASS_PERCENT;
  const supabase = createAdminClient();
  const { error } = await (supabase as any).from('user_content_quiz_attempts').insert({
    user_id: userId,
    content_item_id: contentItemId,
    score_percent: scorePercent,
    passed,
    completed_at: new Date().toISOString(),
  });
  const msg = error?.message ?? (error ? String(error) : null);
  return { error: typeof msg === 'string' ? msg : null };
}

export async function getCaseStudyQuizPassed(userId: string | null, caseStudyId: string): Promise<boolean> {
  if (!userId) return false;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('user_case_study_quiz_attempts')
    .select('id')
    .eq('user_id', userId)
    .eq('case_study_id', caseStudyId)
    .eq('passed', true)
    .limit(1);
  if (error) return false;
  return (data?.length ?? 0) > 0;
}

export async function recordCaseStudyQuizAttempt(
  userId: string,
  caseStudyId: string,
  scorePercent: number,
  passThresholdPercent: number
): Promise<{ error: string | null; passed: boolean }> {
  const passed = scorePercent >= passThresholdPercent;
  const supabase = createAdminClient();
  const { error } = await (supabase as any).from('user_case_study_quiz_attempts').insert({
    user_id: userId,
    case_study_id: caseStudyId,
    score_percent: scorePercent,
    passed,
    completed_at: new Date().toISOString(),
  });
  const msg = error?.message ?? (error ? String(error) : null);
  return { error: typeof msg === 'string' ? msg : null, passed };
}

export async function markLessonComplete(userId: string, lessonId: string): Promise<{ error: string | null }> {
  const supabase = createAdminClient();
  const { error } = await (supabase as any).from('user_lesson_completions').upsert(
    { user_id: userId, lesson_id: lessonId, completed_at: new Date().toISOString() },
    { onConflict: 'user_id,lesson_id' }
  );
  const msg = error?.message ?? (error ? String(error) : null);
  return { error: typeof msg === 'string' ? msg : null };
}

export async function recordQuizAttempt(
  userId: string,
  lessonId: string,
  scorePercent: number,
  modulePassThreshold: number
): Promise<{ error: string | null }> {
  const supabase = createAdminClient();
  const passed = scorePercent >= modulePassThreshold;
  const { error } = await (supabase as any).from('user_quiz_attempts').insert({
    user_id: userId,
    lesson_id: lessonId,
    score_percent: scorePercent,
    passed,
    completed_at: new Date().toISOString(),
  });
  const msg = error?.message ?? (error ? String(error) : null);
  return { error: typeof msg === 'string' ? msg : null };
}

export async function checkAndGrantModuleCertification(userId: string, moduleId: string): Promise<{ error: string | null }> {
  const supabase = createAdminClient();
  const { data: lessons } = await supabase
    .from('learning_lessons')
    .select('id, lesson_type')
    .eq('module_id', moduleId);
  const drafts = await getDraftIds();
  const steps = ((lessons ?? []) as { id: string; lesson_type: string }[]).filter((lesson) => !drafts.has(lesson.id));
  if (steps.length === 0) return { error: null };

  const completed = await getCompletedLessonIds(userId);
  const quizStepIds = steps.filter((s) => s.lesson_type === 'quiz').map((s) => s.id);
  const allQuizPassedSync = await Promise.all(
    quizStepIds.map(async (lid) => {
      const { data: attempts } = await supabase
        .from('user_quiz_attempts')
        .select('passed')
        .eq('user_id', userId)
        .eq('lesson_id', lid);
      return (attempts ?? []).some((a: { passed: boolean }) => a.passed);
    })
  ).then((arr) => arr.every(Boolean));

  const allStepsComplete = steps.every((s) => completed.has(s.id));
  if (!allStepsComplete) return { error: null };
  if (quizStepIds.length > 0 && !allQuizPassedSync) return { error: null };

  const { error } = await (supabase as any).from('user_module_certifications').upsert(
    { user_id: userId, module_id: moduleId, certified_at: new Date().toISOString() },
    { onConflict: 'user_id,module_id', ignoreDuplicates: true }
  );
  return { error: error?.message ?? null };
}

export async function getUserCertifications(userId: string): Promise<{ module_id: string; certified_at: string }[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('user_module_certifications')
    .select('module_id, certified_at')
    .eq('user_id', userId);
  return (data ?? []) as { module_id: string; certified_at: string }[];
}

export interface CertificationWithDetails {
  module_id: string;
  module_slug: string;
  module_title: string;
  certified_at: string;
}

export async function getCertificationsWithDetails(userId: string): Promise<CertificationWithDetails[]> {
  const certs = await getUserCertifications(userId);
  if (certs.length === 0) return [];
  const supabase = createAdminClient();
  const results: CertificationWithDetails[] = [];
  for (const c of certs) {
    const { data: mod } = await supabase
      .from('learning_modules')
      .select('id, slug, title')
      .eq('id', c.module_id)
      .single();
    if (mod) {
      const row = mod as { id: string; slug: string; title: string };
      results.push({
        module_id: row.id,
        module_slug: row.slug,
        module_title: row.title,
        certified_at: c.certified_at,
      });
    }
  }
  return results;
}

export interface CertificateData {
  userName: string;
  /** False when the learner has not given a name, so the certificate cannot be printed yet. */
  hasName: boolean;
  moduleTitle: string;
  moduleSlug: string;
  certifiedAt: string;
  /** Lessons this person finished in the module, quizzes included. */
  lessons: number;
  quizzes: number;
  number: string;
}

/** The same person and module always give the same number, so it can be checked against the public page. */
export function certificateNumber(userId: string, moduleId: string): string {
  const code = createHash('sha256').update(`${userId}:${moduleId}`).digest('hex').slice(0, 8).toUpperCase();
  return `MU-${code.slice(0, 4)}-${code.slice(4)}`;
}

async function readCertificate(userId: string, moduleId: string, certifiedAt: string): Promise<CertificateData | null> {
  const db = createAdminClient() as any;
  const [parent, profile, lessons] = await Promise.all([
    db.from('learning_modules').select('slug, title').eq('id', moduleId).maybeSingle(),
    db.from('profiles').select('full_name').eq('id', userId).maybeSingle(),
    db.from('learning_lessons').select('id, lesson_type').eq('module_id', moduleId),
  ]);
  if (!parent.data) return null;
  const all = (lessons.data ?? []) as { id: string; lesson_type: string | null }[];
  const { data: done } = await db
    .from('user_lesson_completions')
    .select('lesson_id')
    .eq('user_id', userId)
    .in('lesson_id', all.map((lesson) => lesson.id));
  const finished = new Set(((done ?? []) as { lesson_id: string }[]).map((row) => row.lesson_id));
  const own = all.filter((lesson) => finished.has(lesson.id));
  const name = (profile.data?.full_name as string | null)?.trim();
  return {
    userName: name || 'Your name',
    hasName: Boolean(name),
    moduleTitle: parent.data.title,
    moduleSlug: parent.data.slug,
    certifiedAt,
    lessons: own.length,
    quizzes: own.filter((lesson) => lesson.lesson_type === 'quiz').length,
    number: certificateNumber(userId, moduleId),
  };
}

export async function getCertificateData(userId: string, moduleIdOrSlug: string): Promise<CertificateData | null> {
  const db = createAdminClient() as any;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(moduleIdOrSlug);
  const { data: parent } = await db.from('learning_modules').select('id').eq(isUuid ? 'id' : 'slug', moduleIdOrSlug).maybeSingle();
  if (!parent) return null;
  const { data } = await db.from('user_module_certifications').select('certified_at').eq('user_id', userId).eq('module_id', parent.id).maybeSingle();
  return data && readCertificate(userId, parent.id, data.certified_at);
}

/** Public certificate by its share link. No sign-in needed. */
export const getCertificateByShareToken = cache(async (token: string): Promise<CertificateData | null> => {
  if (!token?.trim()) return null;
  const { data } = await (createAdminClient() as any)
    .from('user_module_certifications')
    .select('user_id, module_id, certified_at')
    .eq('share_token', token.trim())
    .maybeSingle();
  return data && readCertificate(data.user_id, data.module_id, data.certified_at);
});

/** Ensure a share token exists for this certification; returns the token. */
export async function ensureCertificateShareToken(userId: string, moduleIdOrSlug: string): Promise<{ token: string; error: string | null }> {
  const supabase = createAdminClient();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(moduleIdOrSlug);
  const moduleQuery = isUuid
    ? supabase.from('learning_modules').select('id').eq('id', moduleIdOrSlug).single()
    : supabase.from('learning_modules').select('id').eq('slug', moduleIdOrSlug).single();
  const { data: mod, error: modError } = await moduleQuery;
  if (modError || !mod) return { token: '', error: 'Module not found' };
  const moduleId = (mod as { id: string }).id;
  const { data: existing } = await supabase
    .from('user_module_certifications')
    .select('share_token')
    .eq('user_id', userId)
    .eq('module_id', moduleId)
    .single();
  const existingToken = (existing as { share_token: string | null } | null)?.share_token;
  if (existingToken) return { token: existingToken, error: null };
  const token = randomBytes(16).toString('base64url');
  const { error: updateError } = await (supabase as any)
    .from('user_module_certifications')
    .update({ share_token: token })
    .eq('user_id', userId)
    .eq('module_id', moduleId);
  if (updateError) return { token: '', error: updateError.message };
  return { token, error: null };
}

export async function getModulePassThreshold(moduleId: string): Promise<number> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from('learning_modules')
    .select('pass_threshold_percent')
    .eq('id', moduleId)
    .single();
  return (data as { pass_threshold_percent?: number } | null)?.pass_threshold_percent ?? 80;
}
