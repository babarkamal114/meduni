'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/lib/auth/requireUser';
import {
  markLessonComplete as markLessonCompleteDb,
  recordQuizAttempt,
  recordContentQuizAttempt,
  recordCaseStudyQuizAttempt,
  checkAndGrantModuleCertification,
  getModulePassThreshold,
  getLessonById,
  getCaseStudyById,
  getContentById,
  ensureCertificateShareToken,
  type QuizQuestion,
} from '@/lib/data/learning';
import { findLesson } from '@/lib/data/learner';
import { siteConfig } from '@/config/site';

export interface LessonProgress {
  error: string | null;
  moduleDone?: boolean;
  courseDone?: boolean;
  /** Set when finishing this lesson earned the module's certificate. */
  certificate?: string;
}

/** What finishing a lesson led to. Read after saving, so it reflects the new state. */
async function progressAfter(userId: string, lessonId: string): Promise<LessonProgress> {
  const place = await findLesson(userId, lessonId);
  if (!place) return { error: null };
  const { course, module } = place;
  return {
    error: null,
    moduleDone: module.done === module.total,
    courseDone: course.done === course.total,
    certificate: module.certifiedAt ? `/dashboard/learning/certificate/${module.slug}` : undefined,
  };
}

/** Finishes a lesson. Refuses quizzes, which have to be passed, and lessons that are still locked. */
export async function finishLesson(lessonId: string): Promise<LessonProgress> {
  const user = await requireUser();
  const place = await findLesson(user.id, lessonId);
  if (!place) return { error: 'This lesson is not available.' };
  if (place.lesson.isQuiz) return { error: 'Pass the quiz to finish this one.' };
  if (place.lesson.locked) return { error: `Finish “${place.blockedBy?.lesson.title}” first.` };
  const { error } = await markLessonCompleteDb(user.id, lessonId);
  if (error) return { error: 'That could not be saved. Check your connection and try again.' };
  await checkAndGrantModuleCertification(user.id, place.module.id);
  revalidatePath('/dashboard', 'layout');
  return progressAfter(user.id, lessonId);
}

export type QuizKind = 'lesson' | 'content' | 'case';

export interface QuizResult {
  error: string | null;
  passed: boolean;
  percent: number;
  /** Questions answered correctly. */
  correct: string[];
  /** Right option for each question. Only sent once the quiz is passed. */
  answerKey?: Record<string, string>;
  explanations?: Record<string, string>;
  progress?: LessonProgress;
}

const answersSchema = z.record(z.string().max(100), z.string().max(100));

async function loadQuiz(
  kind: QuizKind,
  id: string,
  userId: string
): Promise<{ questions: QuizQuestion[]; threshold: number; moduleId?: string } | null> {
  if (kind === 'lesson') {
    const place = await findLesson(userId, id);
    if (!place || place.lesson.locked) return null;
    const data = await getLessonById(id, userId);
    if (!data) return null;
    return {
      questions: data.lesson.questions ?? [],
      threshold: await getModulePassThreshold(data.module.id),
      moduleId: data.module.id,
    };
  }
  if (kind === 'content') {
    const item = await getContentById(id);
    if (!item || !('questions' in item)) return null;
    return { questions: item.questions, threshold: 100 };
  }
  const caseStudy = await getCaseStudyById(id);
  if (!caseStudy) return null;
  return {
    questions: caseStudy.questions ?? [],
    threshold: caseStudy.passThresholdPercent,
  };
}

/** Marks a quiz on the server, saves the attempt, and grants anything it unlocks. */
export async function gradeQuiz(kind: QuizKind, id: string, answers: Record<string, string>): Promise<QuizResult> {
  const fail = (error: string): QuizResult => ({ error, passed: false, percent: 0, correct: [] });
  const user = await requireUser();
  const parsed = answersSchema.safeParse(answers);
  const quiz = await loadQuiz(kind, id, user.id);
  if (!parsed.success || !quiz || quiz.questions.length === 0) return fail('This quiz could not be found.');

  const key = Object.fromEntries(quiz.questions.map((q) => [q.id, q.options.find((o) => o.correct)?.id ?? '']));
  const correct = quiz.questions.filter((q) => key[q.id] && parsed.data[q.id] === key[q.id]).map((q) => q.id);
  const percent = Math.round((correct.length / quiz.questions.length) * 100);
  const passed = percent >= quiz.threshold;

  const saved =
    kind === 'lesson'
      ? await recordQuizAttempt(user.id, id, percent, quiz.threshold)
      : kind === 'content'
        ? await recordContentQuizAttempt(user.id, id, percent)
        : await recordCaseStudyQuizAttempt(user.id, id, percent, quiz.threshold);
  if (saved.error) return fail('Your answers could not be saved. Check your connection and submit again.');

  if (passed && quiz.moduleId) {
    const marked = await markLessonCompleteDb(user.id, id);
    if (marked.error) return fail('You passed, but it could not be saved. Submit again.');
    await checkAndGrantModuleCertification(user.id, quiz.moduleId);
  }
  revalidatePath('/dashboard', 'layout');
  const explanations = Object.fromEntries(quiz.questions.filter((q) => q.explanation).map((q) => [q.id, q.explanation ?? '']));
  return { error: null, passed, percent, correct, answerKey: passed ? key : undefined, explanations: passed ? explanations : undefined, progress: passed && quiz.moduleId ? await progressAfter(user.id, id) : undefined };
}

export async function getOrCreateShareLink(moduleId: string): Promise<{ url?: string; error?: string }> {
  const user = await requireUser();
  const baseUrl = siteConfig.url.replace(/\/$/, '');
  const { token, error } = await ensureCertificateShareToken(user.id, moduleId);
  if (error) return { error };
  return { url: `${baseUrl}/certificate/${token}` };
}
