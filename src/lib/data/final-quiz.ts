import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { isNotThere } from '@/lib/data/enrolments';
import type { QuizQuestion } from '@/lib/data/learning';

/** The quiz at the end of a course. Passing it earns the certificate. */
export interface FinalQuiz {
  courseId: string;
  intro: string;
  questions: QuizQuestion[];
  passPercent: number;
  isLive: boolean;
}

export interface CourseCertificate {
  user_id: string;
  course_id: string;
  certified_at: string;
}

export interface FinalAttempt {
  course_id: string;
  score_percent: number;
  passed: boolean;
  completed_at: string;
}

const from = (table: string): any => (createAdminClient() as any).from(table);

/** Every final quiz by course, or null until the final quiz migration has been run. Holds the answers, so keep it on the server. */
export const readFinalQuizzes = cache(async (): Promise<Map<string, FinalQuiz> | null> => {
  const { data, error } = await from('course_final_quizzes').select('*');
  if (error) {
    if (isNotThere(error)) return null;
    throw new Error(`Could not read final quizzes: ${error.message}`);
  }
  return new Map(
    (data as { course_id: string; intro: string | null; questions: QuizQuestion[] | null; pass_percent: number; is_live: boolean }[]).map((row) => [
      row.course_id,
      { courseId: row.course_id, intro: row.intro ?? '', questions: row.questions ?? [], passPercent: row.pass_percent, isLive: row.is_live },
    ])
  );
});

async function readRows<T>(table: string, narrow: (query: any) => any): Promise<T[]> {
  const rows: T[] = [];
  for (let at = 0; ; at += 1000) {
    const { data, error } = await narrow(from(table).select('*')).order('id').range(at, at + 999);
    if (error && !isNotThere(error)) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...(data ?? []));
    if ((data ?? []).length < 1000) return rows;
  }
}

export const finalAttemptsOf = (userId: string): Promise<FinalAttempt[]> => readRows('user_final_quiz_attempts', (query) => query.eq('user_id', userId));
export const courseCertificatesOf = (userId: string): Promise<CourseCertificate[]> => readRows('course_certificates', (query) => query.eq('user_id', userId));

/** Every course certificate, or only those of some people. */
export const listCourseCertificates = (userIds?: string[]): Promise<CourseCertificate[]> =>
  userIds?.length === 0 ? Promise.resolve([]) : readRows('course_certificates', (query) => (userIds ? query.in('user_id', userIds) : query));

export async function recordFinalAttempt(userId: string, courseId: string, percent: number, passed: boolean): Promise<{ error: string | null }> {
  const { error } = await from('user_final_quiz_attempts').insert({ user_id: userId, course_id: courseId, score_percent: percent, passed });
  return { error: error?.message ?? null };
}

/** Gives someone their certificate. The first date is kept if they pass again. */
export async function awardCourse(userId: string, courseId: string): Promise<{ error: string | null; isNew: boolean }> {
  const { error } = await from('course_certificates').insert({ user_id: userId, course_id: courseId });
  if (error?.code === '23505') return { error: null, isNew: false };
  return { error: error?.message ?? null, isNew: !error };
}
