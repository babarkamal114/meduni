import { formatTicketNumber } from '@/lib/orders/format';
import { cache } from 'react';
import { isBlank } from '@/lib/content/document';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { unfinishedQuestions } from '@/lib/validations/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { looksLikeSpam, SPAM_IN_POSTGRES } from '@/lib/auth/names';
import { readCourses, type LockMode } from '@/lib/data/courses';
import { listLockedQuizzes } from '@/lib/data/quiz-guard';
import { type FinalQuiz, courseCertificatesOf, finalAttemptsOf, listCourseCertificates, readFinalQuizzes } from '@/lib/data/final-quiz';
import { byPosition } from '@/lib/utils/position';
import { enrolmentsOf, listEnrolments } from '@/lib/data/enrolments';
import { getDraftIds } from '@/lib/data/drafts';
import type { Database } from '@/types/database';

/**
 * Reads for the admin area. They use the service role, so every exported
 * function checks for an admin itself: pages render alongside the layout and
 * cannot rely on its check.
 */
type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  email_verified_at: string | null;
  created_at: string;
}
interface Registration {
  id: string;
  user_id: string;
  webinar_id: string;
  created_at: string;
  stripe_payment_intent_id: string | null;
}

const PAGE = 1000;

/** Supabase returns at most 1,000 rows at a time, so read until a short page. */
async function readAll<T>(table: string, columns = '*', order = 'id', narrow: (query: any) => any = (query) => query): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await narrow((createAdminClient() as any).from(table).select(columns)).order(order).range(from, from + PAGE - 1);
    if (error) throw new Error(`Could not read ${table}: ${error.message}`);
    rows.push(...(data as T[]));
    if (data.length < PAGE) return rows;
  }
}

function countBy<T>(rows: T[], key: (row: T) => string): Map<string, number> {
  const counts = new Map<string, number>();
  rows.forEach((row) => counts.set(key(row), (counts.get(key(row)) ?? 0) + 1));
  return counts;
}


/* ---------- Webinars ---------- */

export type WebinarStage = 'draft' | 'upcoming' | 'past' | 'replay';

export interface AdminWebinar {
  id: string;
  slug: string;
  title: string;
  expert: string;
  discipline: string;
  outcomes: string[];
  duration: string;
  price: string;
  status: 'live' | 'upcoming' | 'recorded';
  scheduledAt: string | null;
  joinUrl: string;
  replayUrl: string;
  stage: WebinarStage;
  isDraft: boolean;
  tickets: number;
  issues: string[];
}

const hasPrice = (price: string): boolean => /^£?\s*\d+(\.\d+)?$/.test(price.trim());

function toAdminWebinar(row: Row<'webinars'>, tickets: number, drafts: Set<string>): AdminWebinar {
  const isDraft = drafts.has(row.id);
  const over = row.scheduled_at ? new Date(row.scheduled_at).getTime() + 4 * 3_600_000 < Date.now() : false;
  const replayUrl = row.replay_url ?? '';
  const stage: WebinarStage = isDraft ? 'draft' : replayUrl && (over || row.status === 'recorded') ? 'replay' : over || row.status === 'recorded' ? 'past' : 'upcoming';
  const issues: string[] = [];
  if (stage === 'past') issues.push('No replay link yet');
  if (stage === 'upcoming' || stage === 'draft') {
    if (!row.scheduled_at) issues.push('No date set');
    if (!row.join_url) issues.push('No joining link');
  }
  if (!hasPrice(row.price ?? '')) issues.push('No price, so nobody can buy a ticket');
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    expert: row.expert ?? '',
    discipline: row.discipline ?? '',
    outcomes: Array.isArray(row.outcomes) ? (row.outcomes as string[]) : [],
    duration: row.duration ?? '',
    price: row.price ?? '',
    status: row.status as AdminWebinar['status'],
    scheduledAt: row.scheduled_at,
    joinUrl: row.join_url ?? '',
    replayUrl,
    stage,
    isDraft,
    tickets,
    issues,
  };
}

export const listWebinars = cache(async (): Promise<AdminWebinar[]> => {
  await requireAdmin();
  const [rows, tickets, drafts] = await Promise.all([
    readAll<Row<'webinars'>>('webinars'),
    readAll<{ webinar_id: string }>('webinar_registrations', 'id, webinar_id'),
    getDraftIds(),
  ]);
  const counts = countBy(tickets, (row) => row.webinar_id);
  return rows.map((row) => toAdminWebinar(row, counts.get(row.id) ?? 0, drafts));
});

export async function getWebinar(id: string): Promise<AdminWebinar | null> {
  return (await listWebinars()).find((webinar) => webinar.id === id) ?? null;
}

export interface Attendee {
  registrationId: string;
  userId: string;
  name: string;
  email: string;
  orderId: string;
  bookedAt: string;
  paymentId: string | null;
  /** False for someone who has an account but has never chosen a password or proved their email. */
  hasJoined: boolean;
}

export async function listAttendees(webinarId: string): Promise<Attendee[]> {
  await requireAdmin();
  const tickets = await readAll<Registration>('webinar_registrations', '*', 'id', (query) => query.eq('webinar_id', webinarId));
  const people = await profilesById(tickets.map((ticket) => ticket.user_id));
  return tickets
    .map((ticket) => {
      const person = people.get(ticket.user_id);
      return {
        registrationId: ticket.id,
        userId: ticket.user_id,
        name: person?.full_name?.trim() || 'No name given',
        email: person?.email ?? '',
        orderId: formatTicketNumber(ticket.id),
        bookedAt: ticket.created_at,
        paymentId: ticket.stripe_payment_intent_id ?? null,
        hasJoined: Boolean(person?.email_verified_at),
      };
    })
    .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt));
}

/** Everyone who has bought a course or been given it, newest first. */
export async function listCourseLearners(courseId: string): Promise<Attendee[]> {
  await requireAdmin();
  const enrolments = await listEnrolments(courseId);
  const people = await profilesById(enrolments.map((entry) => entry.user_id));
  return enrolments
    .map((entry) => ({
      registrationId: entry.id,
      userId: entry.user_id,
      name: people.get(entry.user_id)?.full_name?.trim() || 'No name given',
      email: people.get(entry.user_id)?.email ?? '',
      orderId: formatTicketNumber(entry.id),
      bookedAt: entry.created_at,
      paymentId: entry.stripe_payment_intent_id,
      hasJoined: Boolean(people.get(entry.user_id)?.email_verified_at),
    }))
    .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt));
}

async function profilesById(ids: string[]): Promise<Map<string, Profile>> {
  const unique = [...new Set(ids)];
  const people = new Map<string, Profile>();
  // Short lists keep the request address under its length limit.
  for (let at = 0; at < unique.length; at += 100) {
    const { data } = await (createAdminClient() as any)
      .from('profiles')
      .select('id, email, full_name, role, email_verified_at, created_at')
      .in('id', unique.slice(at, at + 100));
    ((data ?? []) as Profile[]).forEach((person) => people.set(person.id, person));
  }
  return people;
}

/* ---------- Learning ---------- */

export interface AdminLesson {
  id: string;
  title: string;
  minutes: string;
  isQuiz: boolean;
  questions: number;
  hasVideo: boolean;
  isDraft: boolean;
  finished: number;
  issues: string[];
}

export interface AdminModule {
  id: string;
  courseId: string | null;
  slug: string;
  title: string;
  description: string;
  passPercent: number;
  isDraft: boolean;
  lessons: AdminLesson[];
  started: number;
  certified: number;
  issues: string[];
}

export interface AdminCourse {
  id: string;
  slug: string;
  title: string;
  description: string;
  coverUrl: string;
  lockMode: LockMode;
  /** 0 is free. */
  pence: number;
  /** People who have bought it, and people who were given it. */
  sold: number;
  given: number;
  isDraft: boolean;
  modules: AdminModule[];
  lessons: number;
  /** Modules and lessons inside that are still drafts. */
  drafts: number;
  started: number;
  finished: number;
  /** The quiz at the end, or null when there is none yet. */
  finalQuiz: FinalQuiz | null;
  /** False until the final quiz migration has been run. */
  canHaveFinalQuiz: boolean;
  /** People who have earned the certificate for this course. */
  certified: number;
  issues: string[];
}

const readCompletions = cache(() =>
  readAll<{ user_id: string; lesson_id: string }>('user_lesson_completions', 'user_id, lesson_id', 'lesson_id', (query) => query.order('user_id'))
);

export const listModules = cache(async (): Promise<AdminModule[]> => {
  await requireAdmin();
  const [modules, lessons, completions, certificates, drafts] = await Promise.all([
    readAll<Row<'learning_modules'> & { course_id?: string | null }>('learning_modules'),
    readAll<Row<'learning_lessons'>>('learning_lessons'),
    readCompletions(),
    readAll<{ user_id: string; module_id: string }>('user_module_certifications', 'user_id, module_id', 'module_id', (query) => query.order('user_id')),
    getDraftIds(),
  ]);
  const finished = countBy(completions, (row) => row.lesson_id);
  const certified = countBy(certificates, (row) => row.module_id);
  const moduleOf = new Map(lessons.map((lesson) => [lesson.id, lesson.module_id]));
  const starters = new Map<string, Set<string>>();
  completions.forEach((row) => {
    const id = moduleOf.get(row.lesson_id);
    if (id) starters.set(id, (starters.get(id) ?? new Set()).add(row.user_id));
  });

  return modules.sort(byPosition).map((module) => {
    const own = lessons
      .filter((lesson) => lesson.module_id === module.id)
      .sort(byPosition)
      .map((lesson): AdminLesson => {
        const isQuiz = lesson.lesson_type === 'quiz';
        const questions = Array.isArray(lesson.quiz_questions) ? lesson.quiz_questions.length : 0;
        const issues: string[] = [];
        const unfinished = isQuiz ? unfinishedQuestions(lesson.quiz_questions) : 0;
        if (isQuiz && questions === 0) issues.push('No questions yet');
        if (unfinished) issues.push(`${unfinished} ${unfinished === 1 ? 'question needs' : 'questions need'} finishing`);
        if (!isQuiz && isBlank(lesson.body) && !lesson.video_url) issues.push('Nothing in it yet');
        else if (!isQuiz && lesson.has_video && !lesson.video_url) issues.push('Video link missing');
        return {
          id: lesson.id,
          title: lesson.title,
          minutes: lesson.duration && lesson.duration !== 'TBA' ? lesson.duration : '',
          isQuiz,
          questions,
          hasVideo: Boolean(lesson.video_url),
          isDraft: drafts.has(lesson.id),
          finished: finished.get(lesson.id) ?? 0,
          issues,
        };
      });
    const issues: string[] = [];
    if (own.length === 0) issues.push('No lessons yet');
    const broken = own.filter((lesson) => !lesson.isDraft && lesson.issues.length > 0).length;
    if (broken) issues.push(`${broken} ${broken === 1 ? 'lesson needs' : 'lessons need'} finishing`);
    return {
      id: module.id,
      courseId: module.course_id ?? null,
      slug: module.slug,
      title: module.title,
      description: module.description ?? '',
      passPercent: module.pass_threshold_percent ?? 80,
      isDraft: drafts.has(module.id),
      lessons: own,
      started: starters.get(module.id)?.size ?? 0,
      certified: certified.get(module.id) ?? 0,
      issues,
    };
  });
});

/** Courses with their modules. `courses` is null until the courses migration has been run. */
export const listCourses = cache(async (): Promise<{ courses: AdminCourse[] | null; loose: AdminModule[] }> => {
  await requireAdmin();
  const [rows, modules, completions, drafts, enrolments, finals, certificates] = await Promise.all([readCourses(), listModules(), readCompletions(), getDraftIds(), listEnrolments(), readFinalQuizzes(), listCourseCertificates()]);
  const certified = countBy(certificates, (row) => row.course_id);
  if (!rows) return { courses: null, loose: modules };
  const doneBy = new Map<string, string[]>();
  completions.forEach((row) => doneBy.set(row.lesson_id, [...(doneBy.get(row.lesson_id) ?? []), row.user_id]));

  const courses = rows.map((course): AdminCourse => {
    const own = modules.filter((module) => module.courseId === course.id);
    const lessons = own.flatMap((module) => module.lessons);
    const live = own.filter((module) => !module.isDraft).flatMap((module) => module.lessons.filter((lesson) => !lesson.isDraft));
    const perLearner = countBy(live.flatMap((lesson) => doneBy.get(lesson.id) ?? []), (user) => user);
    const issues: string[] = [];
    if (own.length === 0) issues.push('No modules yet');
    else if (live.length === 0) issues.push('No live lessons, so learners would see an empty course');
    const broken = own.filter((module) => !module.isDraft && module.issues.length > 0).length;
    if (broken) issues.push(`${broken} ${broken === 1 ? 'module needs' : 'modules need'} finishing`);
    const finalQuiz = finals?.get(course.id) ?? null;
    if (live.length && !finalQuiz?.isLive) issues.push('No final quiz open, so nobody can earn the certificate');
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description ?? '',
      coverUrl: course.cover_url ?? '',
      lockMode: course.lock_mode,
      pence: course.price_pence ?? 0,
      sold: enrolments.filter((entry) => entry.course_id === course.id && entry.stripe_payment_intent_id).length,
      given: enrolments.filter((entry) => entry.course_id === course.id && !entry.stripe_payment_intent_id).length,
      isDraft: drafts.has(course.id),
      modules: own,
      lessons: lessons.length,
      drafts: own.filter((module) => module.isDraft).length + lessons.filter((lesson) => lesson.isDraft).length,
      started: perLearner.size,
      finished: [...perLearner.values()].filter((count) => count === live.length).length,
      finalQuiz,
      canHaveFinalQuiz: finals !== null,
      certified: certified.get(course.id) ?? 0,
      issues,
    };
  });
  return { courses, loose: modules.filter((module) => !rows.some((course) => course.id === module.courseId)) };
});

export async function getAdminCourse(id: string): Promise<AdminCourse | null> {
  await requireAdmin();
  return (await listCourses()).courses?.find((course) => course.id === id) ?? null;
}

export async function getAdminModule(id: string): Promise<AdminModule | null> {
  return (await listModules()).find((module) => module.id === id) ?? null;
}

export interface AdminItem {
  id: string;
  title: string;
  description: string;
  meta: string[];
  type: 'case' | 'pdf' | 'video' | 'quiz';
  isDraft: boolean;
  attempts: number;
  passed: number;
  issues: string[];
}

export const listCases = cache(async (): Promise<AdminItem[]> => {
  await requireAdmin();
  const [cases, steps, attempts, drafts] = await Promise.all([
    readAll<Row<'learning_case_studies'>>('learning_case_studies'),
    readAll<{ case_study_id: string }>('learning_case_study_steps', 'id, case_study_id'),
    readAll<{ user_id: string; case_study_id: string; passed: boolean }>('user_case_study_quiz_attempts', 'id, user_id, case_study_id, passed'),
    getDraftIds(),
  ]);
  const stepCount = countBy(steps, (row) => row.case_study_id);
  return cases.sort(byPosition).map((item) => {
    const own = attempts.filter((row) => row.case_study_id === item.id);
    const questions = Array.isArray(item.quiz_questions) ? item.quiz_questions.length : 0;
    const count = stepCount.get(item.id) ?? 0;
    const difficulty = item.difficulty ?? 'intermediate';
    return {
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      type: 'case',
      meta: [
        item.specialty ?? '',
        difficulty[0].toUpperCase() + difficulty.slice(1),
        `${count} ${count === 1 ? 'step' : 'steps'}`,
        questions ? `${questions} quiz ${questions === 1 ? 'question' : 'questions'}` : 'No quiz',
      ].filter(Boolean),
      isDraft: drafts.has(item.id),
      attempts: new Set(own.map((row) => row.user_id)).size,
      passed: new Set(own.filter((row) => row.passed).map((row) => row.user_id)).size,
      issues: count === 0 ? ['No steps yet'] : [],
    };
  });
});

export const listMaterials = cache(async (): Promise<AdminItem[]> => {
  await requireAdmin();
  const [items, attempts, drafts] = await Promise.all([
    readAll<Row<'learning_content_items'>>('learning_content_items'),
    readAll<{ user_id: string; content_item_id: string; passed: boolean }>('user_content_quiz_attempts', 'id, user_id, content_item_id, passed'),
    getDraftIds(),
  ]);
  return items.sort(byPosition).map((item) => {
    const own = attempts.filter((row) => row.content_item_id === item.id);
    const questions = Array.isArray(item.quiz_questions) ? item.quiz_questions.length : 0;
    const type = item.type as 'pdf' | 'video' | 'quiz';
    const issues: string[] = [];
    if (type === 'pdf' && !item.download_url) issues.push('No file yet');
    if (type === 'video' && !item.video_url) issues.push('No video yet');
    if (type === 'quiz' && !questions) issues.push('No questions yet');
    return {
      id: item.id,
      title: item.title,
      description: item.description ?? '',
      type,
      meta: [{ pdf: 'PDF', video: 'Video', quiz: 'Quiz' }[type], type === 'quiz' && questions ? `${questions} questions` : (item.meta ?? ''), item.estimated_time ?? ''].filter(Boolean),
      isDraft: drafts.has(item.id),
      attempts: new Set(own.map((row) => row.user_id)).size,
      passed: new Set(own.filter((row) => row.passed).map((row) => row.user_id)).size,
      issues,
    };
  });
});

/* ---------- People ---------- */

export interface AdminPerson extends Profile {
  tickets: number;
  lessons: number;
  certificates: number;
}

export const PEOPLE_PER_PAGE = 40;

export async function listPeople({ query = '', role = '', page = 1 }): Promise<{ people: AdminPerson[]; total: number }> {
  await requireAdmin();
  const db = createAdminClient() as any;
  let search = db.from('profiles').select('id, email, full_name, role, email_verified_at, created_at', { count: 'exact' });
  // These characters have a meaning in the filter, so they cannot be searched for.
  const words = query.replace(/[,()%*\\"]/g, ' ').trim();
  if (words) search = search.or(`full_name.ilike.%${words}%,email.ilike.%${words}%`);
  if (role === 'admin') search = search.eq('role', 'admin');
  if (role === 'unverified') search = search.is('email_verified_at', null);
  const from = (Math.max(1, page) - 1) * PEOPLE_PER_PAGE;
  const { data, count, error } = await search.order('created_at', { ascending: false }).range(from, from + PEOPLE_PER_PAGE - 1);
  if (error) throw new Error(`Could not read people: ${error.message}`);
  const profiles = (data ?? []) as Profile[];
  const ids = profiles.map((person) => person.id);
  const tally = async (table: string): Promise<Map<string, number>> =>
    ids.length ? countBy(await readAll<{ user_id: string }>(table, 'user_id', 'user_id', (q) => q.in('user_id', ids)), (row) => row.user_id) : new Map();
  const [tickets, lessons, certificates, courseCertificates] = await Promise.all([
    tally('webinar_registrations'),
    tally('user_lesson_completions'),
    tally('user_module_certifications'),
    listCourseCertificates(ids).then((rows) => countBy(rows, (row) => row.user_id)),
  ]);
  return {
    total: count ?? profiles.length,
    people: profiles.map((person) => ({
      ...person,
      tickets: tickets.get(person.id) ?? 0,
      lessons: lessons.get(person.id) ?? 0,
      certificates: (certificates.get(person.id) ?? 0) + (courseCertificates.get(person.id) ?? 0),
    })),
  };
}

/** Narrows a profiles query to accounts whose name is an advert or a link. Admins are never included. */
const onlySpam = (query: any): any => query.neq('role', 'admin').filter('full_name', 'imatch', SPAM_IN_POSTGRES);

/** Null when the count could not be read. It is a hint in the menus, so it never stops a page from opening. */
export const countSpam = cache(async (): Promise<number | null> => {
  await requireAdmin();
  const { count, error } = await onlySpam((createAdminClient() as any).from('profiles').select('id', { count: 'exact', head: true }));
  if (error) console.error('[admin] could not count spam accounts:', error.message);
  return error ? null : (count ?? 0);
});

export type Suspect = Profile & { tickets: number };

/** One page of accounts that look like spam, newest first. */
export async function listSuspects(page: number): Promise<Suspect[]> {
  await requireAdmin();
  const db = createAdminClient() as any;
  const from = (page - 1) * PEOPLE_PER_PAGE;
  const { data, error } = await onlySpam(db.from('profiles').select('id, email, full_name, role, email_verified_at, created_at'))
    .order('created_at', { ascending: false })
    .order('id')
    .range(from, from + PEOPLE_PER_PAGE - 1);
  if (error) throw new Error(`Could not read spam accounts: ${error.message}`);
  const people = data as Profile[];
  if (!people.length) return [];
  const { data: held } = await db.from('webinar_registrations').select('user_id').in('user_id', people.map((person) => person.id));
  const tickets = countBy((held ?? []) as { user_id: string }[], (row) => row.user_id);
  return people.map((person) => ({ ...person, tickets: tickets.get(person.id) ?? 0 }));
}

/** The next accounts to clear, after the last one looked at. */
export async function nextSpam(after: string, size: number): Promise<{ id: string }[]> {
  await requireAdmin();
  const query = onlySpam((createAdminClient() as any).from('profiles').select('id'));
  const { data, error } = await (after ? query.gt('id', after) : query).order('id').limit(size);
  if (error) throw new Error(error.message);
  return data as { id: string }[];
}

export interface PersonDetail {
  /** Quizzes shut because they left twice. */
  locked: { quizId: string; title: string; until: string }[];
  courses: { id: string; title: string; at: string; paid: boolean }[];
  person: Profile;
  /** Courses they finished and passed. */
  certificates: { id: string; title: string; at: string }[];
  tickets: { registrationId: string; webinarId: string; title: string; bookedAt: string; paid: boolean }[];
  modules: { id: string; title: string; done: number; total: number; certifiedAt: string | null }[];
  quizzes: { title: string; score: number; passed: boolean; at: string }[];
}

export async function getPerson(id: string): Promise<PersonDetail | null> {
  await requireAdmin();
  const person = (await profilesById([id])).get(id);
  if (!person) return null;
  const mine = <T>(table: string, order: string): Promise<T[]> => readAll<T>(table, '*', order, (query) => query.eq('user_id', id));
  const [webinars, modules, cases, materials, tickets, completions, certificates, lessonQuizzes, caseQuizzes, contentQuizzes] = await Promise.all([
    listWebinars(),
    listModules(),
    listCases(),
    listMaterials(),
    mine<Registration>('webinar_registrations', 'id'),
    mine<{ lesson_id: string }>('user_lesson_completions', 'lesson_id'),
    mine<{ module_id: string; certified_at: string }>('user_module_certifications', 'module_id'),
    mine<{ lesson_id: string; score_percent: number; passed: boolean; completed_at: string }>('user_quiz_attempts', 'id'),
    mine<{ case_study_id: string; score_percent: number; passed: boolean; completed_at: string }>('user_case_study_quiz_attempts', 'id'),
    mine<{ content_item_id: string; score_percent: number; passed: boolean; completed_at: string }>('user_content_quiz_attempts', 'id'),
  ]);
  const done = new Set(completions.map((row) => row.lesson_id));
  const titles = new Map<string, string>([
    ...modules.flatMap((module) => module.lessons.map((lesson): [string, string] => [lesson.id, `${module.title}: ${lesson.title}`])),
    ...cases.map((item): [string, string] => [item.id, item.title]),
    ...materials.map((item): [string, string] => [item.id, item.title]),
  ]);
  const quiz = (ref: string, row: { score_percent: number; passed: boolean; completed_at: string }): PersonDetail['quizzes'][number] => ({
    title: titles.get(ref) ?? 'A quiz that has been deleted',
    score: row.score_percent,
    passed: row.passed,
    at: row.completed_at,
  });
  const [courses, enrolments, locked, finalAttempts, courseCertificates] = await Promise.all([readCourses(), enrolmentsOf(id), listLockedQuizzes(id), finalAttemptsOf(id), courseCertificatesOf(id)]);
  const courseTitle = (courseId: string): string => courses?.find((course) => course.id === courseId)?.title ?? 'Course';
  courses?.forEach((course) => titles.set(course.id, `${course.title}: final quiz`));
  return {
    person,
    certificates: courseCertificates.map((row) => ({ id: row.course_id, title: courseTitle(row.course_id), at: row.certified_at })).sort((a, b) => b.at.localeCompare(a.at)),
    locked: locked.map((item) => ({ ...item, title: titles.get(item.quizId) ?? 'A quiz that has been deleted' })),
    courses: enrolments
      .map((entry) => ({ id: entry.course_id, title: courseTitle(entry.course_id), at: entry.created_at, paid: Boolean(entry.stripe_payment_intent_id) }))
      .sort((a, b) => b.at.localeCompare(a.at)),
    tickets: tickets
      .map((ticket) => ({
        registrationId: ticket.id,
        webinarId: ticket.webinar_id,
        title: webinars.find((webinar) => webinar.id === ticket.webinar_id)?.title ?? 'Webinar',
        bookedAt: ticket.created_at,
        paid: Boolean(ticket.stripe_payment_intent_id),
      }))
      .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt)),
    modules: modules
      .map((module) => ({
        id: module.id,
        title: module.title,
        done: module.lessons.filter((lesson) => done.has(lesson.id)).length,
        total: module.lessons.length,
        certifiedAt: certificates.find((row) => row.module_id === module.id)?.certified_at ?? null,
      }))
      .filter((module) => module.done > 0 || module.certifiedAt),
    quizzes: [
      ...lessonQuizzes.map((row) => quiz(row.lesson_id, row)),
      ...finalAttempts.map((row) => quiz(row.course_id, row)),
      ...caseQuizzes.map((row) => quiz(row.case_study_id, row)),
      ...contentQuizzes.map((row) => quiz(row.content_item_id, row)),
    ].sort((a, b) => b.at.localeCompare(a.at)),
  };
}

/* ---------- Overview ---------- */

export interface Overview {
  people: number;
  newPeople: number;
  tickets: number;
  newTickets: number;
  lessonsFinished: number;
  certificates: number;
  /** New accounts per week, oldest first. */
  weeks: { label: string; people: number; tickets: number }[];
  recent: { id: string; name: string; text: string; href: string; at: string }[];
}

export async function getOverview(): Promise<Overview> {
  await requireAdmin();
  const db = createAdminClient() as any;
  const WEEK = 7 * 86_400_000;
  const start = Date.now() - 12 * WEEK;
  const since = new Date(start).toISOString();
  const month = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const total = async (table: string, column = 'user_id', narrow: (query: any) => any = (query) => query): Promise<number> =>
    (await narrow(db.from(table).select(column, { count: 'exact', head: true }))).count ?? 0;
  const joined = (from: string, to?: string): Promise<number> =>
    total('profiles', 'id', (query) => (to ? query.gte('created_at', from).lt('created_at', to) : query.gte('created_at', from)));
  const weekStart = (index: number): string => new Date(start + index * WEEK).toISOString();

  // Sign-ups are counted by the database, because there can be a great many of them.
  const [people, tickets, lessonsFinished, certificates, courseCertificates, newPeople, joinedByWeek, newest, newTickets, webinars] = await Promise.all([
    total('profiles', 'id'),
    total('webinar_registrations', 'id'),
    total('user_lesson_completions'),
    total('user_module_certifications'),
    total('course_certificates'),
    joined(month),
    Promise.all(Array.from({ length: 12 }, (_, index) => joined(weekStart(index), index < 11 ? weekStart(index + 1) : undefined))),
    db.from('profiles').select('id, email, full_name, created_at').order('created_at', { ascending: false }).limit(60),
    readAll<Registration>('webinar_registrations', '*', 'id', (query) => query.gte('created_at', since)),
    listWebinars(),
  ]);
  const newProfiles = (newest.data ?? []) as Profile[];
  const week = (iso: string): number => Math.min(11, Math.floor((new Date(iso).getTime() - start) / WEEK));
  const latest = [...newTickets].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 8);
  const buyers = await profilesById(latest.map((ticket) => ticket.user_id));
  const nameOf = (person?: { full_name: string | null; email: string }): string => (looksLikeSpam(person?.full_name ?? null) ? '' : person?.full_name?.trim()) || person?.email || 'Someone';

  return {
    people,
    newPeople,
    tickets,
    newTickets: newTickets.filter((row) => row.created_at >= month).length,
    lessonsFinished,
    certificates: certificates + courseCertificates,
    weeks: Array.from({ length: 12 }, (_, index) => ({
      label: new Date(start + index * WEEK).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }),
      people: joinedByWeek[index],
      tickets: newTickets.filter((row) => week(row.created_at) === index).length,
    })),
    recent: [
      ...newProfiles.filter((person) => !looksLikeSpam(person.full_name)).map((person) => ({ id: person.id, name: nameOf(person), text: 'joined MedUni', href: `/admin/people/${person.id}`, at: person.created_at })),
      ...latest.map((ticket) => ({
        id: ticket.id,
        name: nameOf(buyers.get(ticket.user_id)),
        text: `got a ticket for ${webinars.find((webinar) => webinar.id === ticket.webinar_id)?.title ?? 'a webinar'}`,
        href: `/admin/webinars/${ticket.webinar_id}/attendees`,
        at: ticket.created_at,
      })),
    ]
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 8),
  };
}

/** When learners were last told about an item, if they have been. */
export async function getAnnouncedAt(id: string, link: string): Promise<string | null> {
  await requireAdmin();
  const { data } = await (createAdminClient() as any).from('notifications').select('created_at, reference_id, link').order('created_at', { ascending: false }).limit(500);
  const match = ((data ?? []) as { created_at: string; reference_id: string | null; link: string }[]).find((row) => row.reference_id === id || row.link === link);
  return match?.created_at ?? null;
}

export async function countEmailRecipients(): Promise<number> {
  await requireAdmin();
  const { count } = await (createAdminClient() as any).from('email_preferences').select('user_id', { count: 'exact', head: true }).eq('marketing_emails', true);
  return count ?? 0;
}
