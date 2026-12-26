import { cache } from 'react';
import type { Database } from '@/types/database';
import { createAdminClient } from '@/lib/supabase/admin';
import { ALL_MODULES, applyLocks, readCourses, type CourseRow, type LockMode } from '@/lib/data/courses';
import { parseLessonDurationToMinutes } from '@/lib/data/dashboard';
import { getWebinars, withoutPrivateLinks, type Webinar } from '@/lib/data/webinars';
import { getDraftIds } from '@/lib/data/drafts';
import type { QuizQuestion } from '@/lib/data/learning';

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];

export interface LearnerLesson {
  id: string;
  title: string;
  duration: string | null;
  isQuiz: boolean;
  isVideo: boolean;
  done: boolean;
  /** An earlier lesson has to be finished first. */
  locked: boolean;
}

export interface LearnerModule {
  id: string;
  slug: string;
  title: string;
  description: string;
  lessons: LearnerLesson[];
  done: number;
  total: number;
  percent: number;
  certifiedAt: string | null;
  lastTouched: string | null;
}

export interface LearnerCourse {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string | null;
  lockMode: LockMode;
  modules: LearnerModule[];
  done: number;
  total: number;
  percent: number;
  next: { module: LearnerModule; lesson: LearnerLesson } | null;
  lastTouched: string | null;
}

export interface LearnerCase {
  id: string;
  title: string;
  description: string;
  specialty: string | null;
  difficulty: string | null;
  estimatedTime: string | null;
  bestScore: number | null;
  passed: boolean;
}

export interface LearnerMaterial {
  id: string;
  type: 'pdf' | 'quiz' | 'video';
  title: string;
  description: string;
  meta: string;
  estimatedTime: string | null;
  passed: boolean;
}

export interface LearnerWebinar extends Webinar {
  orderId: string | null;
}

export interface LearnerSnapshot {
  courses: LearnerCourse[];
  /** Every module, in course order. */
  modules: LearnerModule[];
  cases: LearnerCase[];
  materials: LearnerMaterial[];
  webinars: LearnerWebinar[];
  /** The lesson to pick up next. */
  next: { module: LearnerModule; lesson: LearnerLesson } | null;
  lessonsDone: number;
  lessonsTotal: number;
  minutes: number;
  quizAverage: number | null;
  certificates: number;
  /** ISO times of everything the learner has finished. */
  activity: string[];
}

/** One read of everything the learner pages need. Cached for the length of a request. Only pass `withDrafts` for an admin preview. */
export const getLearnerSnapshot = cache(async (userId: string, withDrafts = false): Promise<LearnerSnapshot> => {
  // Lessons are read here and nowhere in the browser, so a lock cannot be stepped around.
  const supabase = createAdminClient();
  const all = async <T>(table: string, order?: string): Promise<T[]> => {
    const query = (supabase as any).from(table).select('*');
    const { data } = await (order ? query.order(order, { ascending: true }) : query);
    return (data ?? []) as T[];
  };
  const mine = async <T>(table: string): Promise<T[]> => {
    const { data } = await (supabase as any).from(table).select('*').eq('user_id', userId);
    return (data ?? []) as T[];
  };

  const [allModules, allLessons, allCases, allMaterials, webinars, completions, certs, quizzes, contentQuizzes, caseQuizzes, tickets, drafts, courseRows] =
    await Promise.all([
      all<Row<'learning_modules'> & { course_id?: string | null }>('learning_modules', 'sort_order'),
      all<Row<'learning_lessons'>>('learning_lessons', 'sort_order'),
      all<Row<'learning_case_studies'>>('learning_case_studies', 'sort_order'),
      all<Row<'learning_content_items'>>('learning_content_items', 'sort_order'),
      getWebinars(true),
      mine<{ lesson_id: string; completed_at: string }>('user_lesson_completions'),
      mine<{ module_id: string; certified_at: string }>('user_module_certifications'),
      mine<{ lesson_id: string; score_percent: number; completed_at: string }>('user_quiz_attempts'),
      mine<{ content_item_id: string; score_percent: number; passed: boolean; completed_at: string }>('user_content_quiz_attempts'),
      mine<{ case_study_id: string; score_percent: number; passed: boolean; completed_at: string }>('user_case_study_quiz_attempts'),
      mine<{ id: string; webinar_id: string; created_at: string }>('webinar_registrations'),
      getDraftIds(),
      readCourses(),
    ]);
  const live = <T extends { id: string }>(rows: T[]): T[] => rows.filter((row) => withDrafts || !drafts.has(row.id));
  const [cases, materials] = [live(allCases), live(allMaterials)];
  const rows = live(courseRows ?? [ALL_MODULES]);
  const courseOf = new Map(allModules.map((module) => [module.id, courseRows ? (module.course_id ?? null) : ALL_MODULES.id]));
  if (withDrafts && allModules.some((module) => !courseOf.get(module.id))) {
    allModules.filter((module) => !courseOf.get(module.id)).forEach((module) => courseOf.set(module.id, 'loose'));
    rows.push({ ...ALL_MODULES, id: 'loose', slug: 'loose', title: 'Modules without a course' });
  }
  const modules = live(allModules).filter((module) => rows.some((course) => course.id === courseOf.get(module.id)));
  const lessons = live(allLessons).filter((lesson) => modules.some((module) => module.id === lesson.module_id));

  const completedAt = new Map(completions.map((row) => [row.lesson_id, row.completed_at]));
  const certifiedAt = new Map(certs.map((row) => [row.module_id, row.certified_at]));

  const learnerModules: LearnerModule[] = modules.map((module) => {
    const own = lessons
      .filter((lesson) => lesson.module_id === module.id)
      .map((lesson) => ({
        id: lesson.id,
        title: lesson.title,
        duration: lesson.duration,
        isQuiz: lesson.lesson_type === 'quiz',
        isVideo: lesson.lesson_type !== 'quiz' && Boolean(lesson.video_url),
        done: completedAt.has(lesson.id),
        locked: false,
      }));
    const done = own.filter((lesson) => lesson.done).length;
    const touched = own.map((lesson) => completedAt.get(lesson.id)).filter((at): at is string => Boolean(at));
    return {
      id: module.id,
      slug: module.slug,
      title: module.title,
      description: module.description ?? '',
      lessons: own,
      done,
      total: own.length,
      percent: own.length ? Math.round((done / own.length) * 100) : 0,
      certifiedAt: certifiedAt.get(module.id) ?? null,
      lastTouched: touched.sort().at(-1) ?? null,
    };
  });

  const courses = rows.map((course: CourseRow): LearnerCourse => {
    const own = learnerModules.filter((module) => courseOf.get(module.id) === course.id);
    applyLocks(own, course.lock_mode);
    const [done, total] = [own.reduce((sum, module) => sum + module.done, 0), own.reduce((sum, module) => sum + module.total, 0)];
    // In a course that locks as a whole there is one open lesson. Otherwise pick up the module they were in.
    const recent = [...own].sort((a, b) => (b.lastTouched ?? '').localeCompare(a.lastTouched ?? ''));
    const module = (course.lock_mode === 'course' ? own : recent).find((entry) => entry.lessons.some((lesson) => !lesson.done && !lesson.locked));
    const lesson = module?.lessons.find((entry) => !entry.done && !entry.locked);
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description ?? '',
      coverUrl: course.cover_url,
      lockMode: course.lock_mode,
      modules: own,
      done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      next: module && lesson ? { module, lesson } : null,
      lastTouched: own.map((entry) => entry.lastTouched ?? '').sort().at(-1) || null,
    };
  });

  const next = courses.filter((course) => course.next).sort((a, b) => (b.lastTouched ?? '').localeCompare(a.lastTouched ?? ''))[0]?.next ?? null;

  const ticketByWebinar = new Map(tickets.map((ticket) => [ticket.webinar_id, ticket]));
  const scores = [...quizzes, ...contentQuizzes, ...caseQuizzes].map((row) => row.score_percent);
  const doneLessons = lessons.filter((lesson) => completedAt.has(lesson.id));

  return {
    courses,
    modules: courses.flatMap((course) => course.modules),
    cases: cases.map((item) => {
      const attempts = caseQuizzes.filter((row) => row.case_study_id === item.id);
      return {
        id: item.id,
        title: item.title,
        description: item.description ?? '',
        specialty: item.specialty ?? null,
        difficulty: item.difficulty ?? null,
        estimatedTime: item.estimated_time ?? null,
        bestScore: attempts.length ? Math.max(...attempts.map((row) => row.score_percent)) : null,
        passed: attempts.some((row) => row.passed),
      };
    }),
    materials: materials.map((item) => ({
      id: item.id,
      type: item.type as LearnerMaterial['type'],
      title: item.title,
      description: item.description ?? '',
      meta: item.meta ?? '',
      estimatedTime: item.estimated_time ?? null,
      passed: contentQuizzes.some((row) => row.content_item_id === item.id && row.passed),
    })),
    // A ticket holder keeps their webinar even if it goes back to drafts.
    webinars: webinars.filter((webinar) => !drafts.has(webinar.id) || ticketByWebinar.has(webinar.id)).map((webinar) => {
      const ticket = ticketByWebinar.get(webinar.id);
      return {
        ...withoutPrivateLinks(webinar),
        purchased: Boolean(ticket),
        orderId: ticket ? `MU-${ticket.id.slice(0, 8).toUpperCase()}` : null,
      };
    }),
    next,
    lessonsDone: doneLessons.length,
    lessonsTotal: lessons.length,
    minutes: doneLessons.reduce((sum, lesson) => sum + parseLessonDurationToMinutes(lesson.duration), 0),
    quizAverage: scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null,
    certificates: certs.length,
    activity: [...completions, ...quizzes, ...contentQuizzes, ...caseQuizzes].map((row) => row.completed_at),
  };
});

export interface LessonPlace {
  course: LearnerCourse;
  module: LearnerModule;
  lesson: LearnerLesson;
  previous: { module: LearnerModule; lesson: LearnerLesson } | null;
  following: { module: LearnerModule; lesson: LearnerLesson } | null;
  /** The lesson to finish first, when this one is locked. */
  blockedBy: { module: LearnerModule; lesson: LearnerLesson } | null;
}

/** Where a lesson sits in its course, or null when this learner cannot see it. */
export async function findLesson(userId: string, lessonId: string, withDrafts = false): Promise<LessonPlace | null> {
  const { courses } = await getLearnerSnapshot(userId, withDrafts);
  for (const course of courses) {
    const steps = course.modules.flatMap((module) => module.lessons.map((lesson) => ({ module, lesson })));
    const at = steps.findIndex((step) => step.lesson.id === lessonId);
    if (at < 0) continue;
    const before = steps.slice(0, at).filter((step) => !step.lesson.done && (course.lockMode === 'course' || step.module === steps[at].module));
    return { course, ...steps[at], previous: steps[at - 1] ?? null, following: steps[at + 1] ?? null, blockedBy: steps[at].lesson.locked ? (before[0] ?? null) : null };
  }
  return null;
}

export interface PublicQuestion {
  id: string;
  question: string;
  options: { id: string; label: string }[];
}

/** Questions without the answer key, safe to send to the browser. */
export function toPublicQuestions(questions: QuizQuestion[] = []): PublicQuestion[] {
  return questions.map(({ id, question, options }) => ({
    id,
    question,
    options: options.map((option) => ({ id: option.id, label: option.label })),
  }));
}
