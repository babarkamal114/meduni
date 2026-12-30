import { createAdminClient } from '@/lib/supabase/admin';
import { isNotThere } from '@/lib/data/enrolments';
import { getDraftIds } from '@/lib/data/drafts';
import { ukDay } from '@/lib/utils/study';

export const ACTIVITY_FILTERS = ['all', 'lessons', 'quizzes', 'webinars'] as const;
export type ActivityFilter = (typeof ACTIVITY_FILTERS)[number];
export type ActivityKind = 'lesson' | 'quiz' | 'material' | 'case' | 'webinar' | 'certificate' | 'final' | 'award';

export interface ActivityItem {
  key: string;
  kind: ActivityKind;
  title: string;
  /** Where to open it, or null when it has since been taken down. */
  href: string | null;
  score: number | null;
  passed: boolean;
  /** The UK day it happened, as 2026-12-30, with how to say it and the time. */
  day: string;
  dayLabel: string;
  time: string;
}

/** Where the last page stopped: a time, and how many entries at exactly that time were already shown. */
export interface ActivityCursor {
  at: string;
  skip: number;
}

export interface ActivityPage {
  items: ActivityItem[];
  /** Null when there is nothing older. */
  cursor: ActivityCursor | null;
}

export const ACTIVITY_PAGE_SIZE = 15;

interface Entry {
  kind: ActivityKind;
  ref: string;
  at: string;
  score: number | null;
  passed: boolean;
}

const SOURCES: { kind: ActivityKind; filter: ActivityFilter | null; table: string; ref: string; at: string }[] = [
  { kind: 'lesson', filter: 'lessons', table: 'user_lesson_completions', ref: 'lesson_id', at: 'completed_at' },
  { kind: 'quiz', filter: 'quizzes', table: 'user_quiz_attempts', ref: 'lesson_id', at: 'completed_at' },
  { kind: 'material', filter: 'quizzes', table: 'user_content_quiz_attempts', ref: 'content_item_id', at: 'completed_at' },
  { kind: 'case', filter: 'quizzes', table: 'user_case_study_quiz_attempts', ref: 'case_study_id', at: 'completed_at' },
  { kind: 'webinar', filter: 'webinars', table: 'webinar_registrations', ref: 'webinar_id', at: 'created_at' },
  { kind: 'certificate', filter: null, table: 'user_module_certifications', ref: 'module_id', at: 'certified_at' },
  { kind: 'final', filter: 'quizzes', table: 'user_final_quiz_attempts', ref: 'course_id', at: 'completed_at' },
  { kind: 'award', filter: null, table: 'course_certificates', ref: 'course_id', at: 'certified_at' },
];

const NAMELESS: Record<ActivityKind, string> = {
  lesson: 'A lesson',
  quiz: 'A quiz',
  material: 'A quiz',
  case: 'A case study',
  webinar: 'A webinar',
  certificate: 'A module',
  final: 'A course',
  award: 'A course',
};

function dayLabel(day: string, now: Date): string {
  if (day === ukDay(now)) return 'Today';
  if (day === ukDay(new Date(new Date(`${ukDay(now)}T12:00:00Z`).getTime() - 86_400_000))) return 'Yesterday';
  const isThisYear = day.slice(0, 4) === ukDay(now).slice(0, 4);
  return new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: isThisYear ? undefined : 'numeric', timeZone: 'UTC' });
}

/**
 * One page of what a learner has done, newest first. Each page starts where the last one stopped,
 * so something finished in between never repeats or hides an entry.
 */
export async function getActivity(userId: string, { filter = 'all', cursor = null, size = ACTIVITY_PAGE_SIZE }: { filter?: ActivityFilter; cursor?: ActivityCursor | null; size?: number } = {}): Promise<ActivityPage> {
  const db = createAdminClient() as any;
  const sources = SOURCES.filter((source) => filter === 'all' || source.filter === filter);
  const skip = cursor?.skip ?? 0;

  // Passing a quiz also finishes its lesson. The quiz entry has the score, so only that one is listed.
  const quizzes = sources.some((source) => source.kind === 'lesson') ? (((await db.from('learning_lessons').select('id').eq('lesson_type', 'quiz')).data ?? []) as { id: string }[]) : [];

  const read = await Promise.all(
    sources.map(async (source) => {
      let query = db.from(source.table).select('*').eq('user_id', userId);
      if (cursor) query = query.lte(source.at, cursor.at);
      if (source.kind === 'lesson' && quizzes.length) query = query.not('lesson_id', 'in', `(${quizzes.map((lesson) => lesson.id).join(',')})`);
      // Entries at the same moment need an order of their own, or a page could end between them and lose some.
      query = query.order(source.at, { ascending: false }).order(source.ref);
      if (source.filter === 'quizzes') query = query.order('score_percent');
      const { data, error } = await query.limit(size + skip + 1);
      if (error && !isNotThere(error)) console.error(`[activity] ${source.table}:`, error.message);
      return { failed: Boolean(error), entries: ((data ?? []) as Record<string, any>[]).map((row): Entry => ({ kind: source.kind, ref: String(row[source.ref]), at: String(row[source.at]), score: row.score_percent ?? null, passed: Boolean(row.passed) })) };
    })
  );
  if (read.every((source) => source.failed)) throw new Error('Activity could not be read');

  // Times are compared as text, because the database keeps finer time than a JavaScript date does.
  // Sorting keeps ties in the order they came, which is the same for every page.
  const found = read
    .flatMap((source) => source.entries)
    .sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? 1 : -1))
    .slice(skip);
  const page = found.slice(0, size);
  const last = page.at(-1);
  const next = last && found.length > size ? { at: last.at, skip: page.filter((entry) => entry.at === last.at).length + (cursor?.at === last.at ? skip : 0) } : null;

  return { items: await describe(db, page), cursor: next };
}

/** Adds the names and links, reading only what is on this page. */
async function describe(db: any, page: Entry[]): Promise<ActivityItem[]> {
  const refs = (...kinds: ActivityKind[]): string[] => [...new Set(page.filter((entry) => kinds.includes(entry.kind)).map((entry) => entry.ref))];
  const byId = async (table: string, columns: string, ids: string[]): Promise<Map<string, any>> =>
    new Map(ids.length ? (((await db.from(table).select(columns).in('id', ids)).data ?? []) as { id: string }[]).map((row) => [row.id, row]) : []);

  const [lessons, materials, cases, webinars, courses, drafts] = await Promise.all([
    byId('learning_lessons', 'id, title, module_id', refs('lesson', 'quiz')),
    byId('learning_content_items', 'id, title', refs('material')),
    byId('learning_case_studies', 'id, title', refs('case')),
    byId('webinars', 'id, title, slug', refs('webinar')),
    byId('learning_courses', 'id, title, slug', refs('final', 'award')),
    getDraftIds(),
  ]);
  const modules = await byId('learning_modules', 'id, title, slug', [...new Set([...refs('certificate'), ...[...lessons.values()].map((lesson) => lesson.module_id)])]);

  const now = new Date();
  return page.map((entry): ActivityItem => {
    const table = { lesson: lessons, quiz: lessons, material: materials, case: cases, webinar: webinars, certificate: modules, final: courses, award: courses }[entry.kind];
    const row = table.get(entry.ref);
    const module = row?.module_id ? modules.get(row.module_id) : undefined;
    const isDown = drafts.has(entry.ref) || (module && drafts.has(module.id));
    const href =
      !row || (!['webinar', 'certificate', 'award'].includes(entry.kind) && isDown)
        ? null
        : {
            lesson: module && `/dashboard/learning/module/${module.slug}/lesson/${entry.ref}`,
            quiz: module && `/dashboard/learning/module/${module.slug}/lesson/${entry.ref}`,
            material: `/dashboard/learning/content/${entry.ref}`,
            case: `/dashboard/learning/case-study/${entry.ref}`,
            webinar: `/dashboard/webinars/${row.slug}`,
            certificate: `/dashboard/learning/certificate/${entry.ref}`,
            final: `/dashboard/learning/course/${row.slug}`,
            award: `/dashboard/learning/certificate/${entry.ref}`,
          }[entry.kind] || null;
    const at = new Date(entry.at);
    const day = ukDay(at);
    return {
      key: `${entry.kind}-${entry.ref}-${entry.at}-${entry.score ?? ''}`,
      kind: entry.kind,
      title: row?.title ?? NAMELESS[entry.kind],
      href,
      score: entry.score,
      passed: entry.passed,
      day,
      dayLabel: dayLabel(day, now),
      time: at.toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' }),
    };
  });
}
