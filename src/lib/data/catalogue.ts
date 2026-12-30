import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { parseLessonDurationToMinutes } from '@/lib/data/dashboard';
import { ALL_MODULES, readCourses } from '@/lib/data/courses';
import { readFinalQuizzes } from '@/lib/data/final-quiz';
import { getDraftIds } from '@/lib/data/drafts';

export interface CatalogueLesson {
  id: string;
  title: string;
  duration: string | null;
  kind: 'video' | 'quiz' | 'reading';
}

export interface CatalogueCourse {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string | null;
  /** 0 is free. */
  pence: number;
  lessons: number;
  quizzes: number;
  modules: { id: string; title: string; description: string; lessons: CatalogueLesson[] }[];
  /** It ends with a final quiz, and passing that earns a certificate. */
  hasCertificate: boolean;
}

/** "6 lessons, 1 quiz", the same way everywhere. */
export function lessonCount(lessons: CatalogueLesson[]): string {
  const quizzes = lessons.filter((lesson) => lesson.kind === 'quiz').length;
  const rest = lessons.length - quizzes;
  return [rest && `${rest} ${rest === 1 ? 'lesson' : 'lessons'}`, quizzes && `${quizzes} ${quizzes === 1 ? 'quiz' : 'quizzes'}`].filter(Boolean).join(', ');
}

/** How long the lessons take together, or 0 when nobody has said. */
export const courseMinutes = (course: CatalogueCourse): number => course.modules.flatMap((module) => module.lessons).reduce((sum, lesson) => sum + parseLessonDurationToMinutes(lesson.duration), 0);

export interface CatalogueCase {
  id: string;
  title: string;
  description: string;
  specialty: string;
  difficulty: string;
  time: string;
}

/**
 * What anyone may see about the courses and case studies before signing in: titles and
 * outlines only. Lesson text, video links and quiz answers are never read here.
 */
export const getCatalogue = cache(async (): Promise<{ courses: CatalogueCourse[]; cases: CatalogueCase[] }> => {
  const db = createAdminClient() as any;
  const read = async <T>(table: string, columns: string): Promise<T[]> => {
    const { data, error } = await db.from(table).select(columns).order('sort_order').order('created_at').order('title');
    if (error) console.error(`[catalogue] could not read ${table}:`, error.message);
    return (data ?? []) as T[];
  };
  const [courses, modules, lessons, cases, drafts, finals] = await Promise.all([
    readCourses(),
    // Every column, because course_id is only there once the courses migration has been run.
    read<{ id: string; title: string; description: string | null; course_id?: string | null }>('learning_modules', '*'),
    read<{ id: string; module_id: string; title: string; duration: string | null; lesson_type: string | null; has_video: boolean | null }>('learning_lessons', 'id, module_id, title, duration, lesson_type, has_video, sort_order'),
    read<{ id: string; title: string; description: string | null; specialty: string | null; difficulty: string | null; estimated_time: string | null }>(
      'learning_case_studies',
      'id, title, description, specialty, difficulty, estimated_time, sort_order'
    ),
    getDraftIds(),
    readFinalQuizzes(),
  ]);
  const live = <T extends { id: string }>(rows: T[]): T[] => rows.filter((row) => !drafts.has(row.id));

  return {
    courses: live(courses ?? [ALL_MODULES])
      .map((course): CatalogueCourse => {
        const own = live(modules)
          .filter((module) => !courses || module.course_id === course.id)
          .map((module) => ({
            id: module.id,
            title: module.title,
            description: module.description ?? '',
            lessons: live(lessons)
              .filter((lesson) => lesson.module_id === module.id)
              .map((lesson): CatalogueLesson => ({
                id: lesson.id,
                title: lesson.title,
                duration: lesson.duration && lesson.duration !== 'TBA' ? lesson.duration : null,
                kind: lesson.lesson_type === 'quiz' ? 'quiz' : lesson.has_video ? 'video' : 'reading',
              })),
          }))
          .filter((module) => module.lessons.length > 0);
        const all = own.flatMap((module) => module.lessons);
        return {
          id: course.id,
          slug: course.slug,
          title: course.title,
          description: course.description ?? '',
          coverUrl: course.cover_url,
          pence: course.price_pence ?? 0,
          lessons: all.length,
          quizzes: all.filter((lesson) => lesson.kind === 'quiz').length,
          modules: own,
          hasCertificate: Boolean(finals?.get(course.id)?.isLive && finals.get(course.id)!.questions.length),
        };
      })
      // A course with nothing to open yet is not worth signing up for.
      .filter((course) => course.lessons > 0),
    cases: live(cases).map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      specialty: item.specialty ?? '',
      difficulty: item.difficulty ?? '',
      time: item.estimated_time ?? '',
    })),
  };
});

export async function getCatalogueCourse(slug: string): Promise<CatalogueCourse | undefined> {
  return (await getCatalogue()).courses.find((course) => course.slug === slug);
}

/** Opens a learning page, by way of creating an account for anyone who is not signed in. */
export const entryHref = (path: string, isSignedIn: boolean): string => (isSignedIn ? path : `/sign-up?redirect=${encodeURIComponent(path)}`);

export const coursePath = (slug: string): string => `/dashboard/learning/course/${slug}`;
export const casePath = (id: string): string => `/dashboard/learning/case-study/${id}`;

/** One line on what courses cost, true whatever mix is on sale. */
export function costLine(courses: CatalogueCourse[]): string {
  const paid = courses.filter((course) => course.pence).length;
  if (!paid) return 'Free with an account.';
  return paid === courses.length ? 'Pay once for each, with no subscription.' : 'Some are free with an account. For the others you pay once, with no subscription.';
}
