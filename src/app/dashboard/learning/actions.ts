'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { requireUser } from '@/lib/auth/requireUser';
import {
  markLessonComplete as markLessonCompleteDb,
  recordQuizAttempt,
  recordContentQuizAttempt,
  recordCaseStudyQuizAttempt,
  getModulePassThreshold,
  getLessonById,
  getCaseStudyById,
  getContentById,
  ensureCertificateShareToken,
  type QuizQuestion,
} from '@/lib/data/learning';
import { awardCourse, readFinalQuizzes, recordFinalAttempt } from '@/lib/data/final-quiz';
import { findLesson, getLearnerSnapshot, toPublicQuestions, type PublicQuestion } from '@/lib/data/learner';
import { readQuizGuard } from '@/lib/data/quiz-guard';
import { sendCertificate, sendProgress } from '@/lib/email/workflows';
import { isFinalNext } from '@/lib/utils/final-quiz';
import { tooMany } from '@/lib/security/rate-limit';
import { siteConfig } from '@/config/site';

export interface LessonProgress {
  error: string | null;
  moduleDone?: boolean;
  courseDone?: boolean;
  /** Set when the final quiz is what comes next. */
  finalQuiz?: string;
  /** Set when passing the final quiz earned the course certificate. */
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
    finalQuiz: isFinalNext(course) ? `/dashboard/learning/course/${course.slug}/final-quiz` : undefined,
  };
}

/** Finishes a lesson. Refuses quizzes, which have to be passed, and lessons that are still locked. */
export async function finishLesson(lessonId: string): Promise<LessonProgress> {
  const user = await requireUser();
  const place = await findLesson(user.id, lessonId);
  if (!place) return { error: 'This lesson is not available.' };
  if (place.lesson.isQuiz) return { error: 'Pass the quiz to finish this one.' };
  if (place.course.needsBuying) return { error: 'Buy this course to open its lessons.' };
  if (place.lesson.locked) return { error: `Finish “${place.blockedBy?.lesson.title}” first.` };
  const { error } = await markLessonCompleteDb(user.id, lessonId);
  if (error) return { error: 'That could not be saved. Check your connection and try again.' };
  // Finishing it a second time is not news.
  if (!place.lesson.done) after(() => sendProgress(user.id, lessonId));
  revalidatePath('/dashboard', 'layout');
  return progressAfter(user.id, lessonId);
}

export type QuizKind = 'lesson' | 'content' | 'case' | 'final';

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
  /** Set when it was not marked, because the quiz is locked. */
  lockedUntil?: string;
}

const answersSchema = z.record(z.string().max(100), z.string().max(100));

async function loadQuiz(
  kind: QuizKind,
  id: string,
  userId: string
): Promise<{ questions: QuizQuestion[]; threshold: number; wasDone?: boolean } | null> {
  if (kind === 'final') {
    // Shut until every module is finished, whatever address or button it was asked for from.
    const course = (await getLearnerSnapshot(userId)).courses.find((item) => item.id === id);
    const final = course?.finalQuiz?.isOpen ? (await readFinalQuizzes())?.get(id) : undefined;
    return final ? { questions: final.questions, threshold: final.passPercent } : null;
  }
  if (kind === 'lesson') {
    const place = await findLesson(userId, id);
    if (!place || place.lesson.locked) return null;
    const data = await getLessonById(id, userId);
    if (!data) return null;
    return {
      questions: data.lesson.questions ?? [],
      threshold: await getModulePassThreshold(data.module.id),
      wasDone: place.lesson.done,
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

export type OpenedQuiz = { questions: PublicQuestion[] } | { lockedUntil: string } | { error: string };

/** Hands over the questions when someone starts. Until then they are not in the page at all. */
export async function openQuiz(kind: QuizKind, id: string): Promise<OpenedQuiz> {
  const user = await requireUser();
  const wait = await tooMany([['quiz', user.id]]);
  if (wait) return { error: wait };
  const { lockedUntil } = await readQuizGuard(user.id, id);
  if (lockedUntil) return { lockedUntil };
  const quiz = await loadQuiz(kind, id, user.id);
  if (!quiz?.questions.length) return { error: 'This quiz could not be opened. Reload the page and try again.' };
  return { questions: toPublicQuestions(quiz.questions) };
}

/** Marks a quiz on the server, saves the attempt, and grants anything it unlocks. */
export async function gradeQuiz(kind: QuizKind, id: string, answers: Record<string, string>): Promise<QuizResult> {
  const fail = (error: string): QuizResult => ({ error, passed: false, percent: 0, correct: [] });
  const user = await requireUser();
  const wait = await tooMany([['quiz', user.id]]);
  if (wait) return fail(wait);
  const parsed = answersSchema.safeParse(answers);
  const { lockedUntil } = await readQuizGuard(user.id, id);
  if (lockedUntil) return { ...fail('This quiz is locked because you left it twice.'), lockedUntil };
  const quiz = await loadQuiz(kind, id, user.id);
  if (!parsed.success || !quiz || quiz.questions.length === 0) return fail('This quiz could not be found.');

  const key = Object.fromEntries(quiz.questions.map((q) => [q.id, q.options.find((o) => o.correct)?.id ?? '']));
  const correct = quiz.questions.filter((q) => key[q.id] && parsed.data[q.id] === key[q.id]).map((q) => q.id);
  const percent = Math.round((correct.length / quiz.questions.length) * 100);
  const passed = percent >= quiz.threshold;

  const saved =
    kind === 'lesson'
      ? await recordQuizAttempt(user.id, id, percent, quiz.threshold)
      : kind === 'final'
        ? await recordFinalAttempt(user.id, id, percent, passed)
      : kind === 'content'
        ? await recordContentQuizAttempt(user.id, id, percent)
        : await recordCaseStudyQuizAttempt(user.id, id, percent, quiz.threshold);
  if (saved.error) return fail('Your answers could not be saved. Check your connection and submit again.');

  let progress: LessonProgress | undefined;
  if (passed && kind === 'final') {
    const award = await awardCourse(user.id, id);
    if (award.error) return fail('You passed, but your certificate could not be saved. Submit again.');
    if (award.isNew) after(() => sendCertificate(user.id, id));
    progress = { error: null, courseDone: true, certificate: `/dashboard/learning/certificate/${id}` };
  }
  if (passed && kind === 'lesson') {
    const marked = await markLessonCompleteDb(user.id, id);
    if (marked.error) return fail('You passed, but it could not be saved. Submit again.');
    if (!quiz.wasDone) after(() => sendProgress(user.id, id));
    progress = await progressAfter(user.id, id);
  }
  revalidatePath('/dashboard', 'layout');
  const explanations = Object.fromEntries(quiz.questions.filter((q) => q.explanation).map((q) => [q.id, q.explanation ?? '']));
  return { error: null, passed, percent, correct, answerKey: passed ? key : undefined, explanations: passed ? explanations : undefined, progress };
}

export async function getOrCreateShareLink(ref: string): Promise<{ url?: string; error?: string }> {
  const user = await requireUser();
  const baseUrl = siteConfig.url.replace(/\/$/, '');
  const { token, error } = await ensureCertificateShareToken(user.id, ref);
  if (error) return { error };
  return { url: `${baseUrl}/certificate/${token}` };
}
