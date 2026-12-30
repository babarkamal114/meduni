import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';

/** course: every lesson in order. module: in order inside each module. off: all open. */
export type LockMode = 'course' | 'module' | 'off';

export interface CourseRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  lock_mode: LockMode;
  sort_order: number;
  /** 0 is free. Missing until the paid courses migration has been run. */
  price_pence?: number;
}

/** Null until the courses migration has been run on this database. */
export const readCourses = cache(async (): Promise<CourseRow[] | null> => {
  const { data, error } = await (createAdminClient() as any).from('learning_courses').select('*').order('sort_order').order('created_at').order('title');
  if (!error) return data as CourseRow[];
  // 42P01 and PGRST205 both mean the table is not there yet.
  if (error.code === '42P01' || error.code === 'PGRST205') return null;
  throw new Error(`Could not read courses: ${error.message}`);
});

/** Stands in for a real course until the migration has been run, so learners never lose their modules. */
export const ALL_MODULES: CourseRow = {
  id: 'all',
  slug: 'all',
  title: 'Clinical essentials',
  description: null,
  cover_url: null,
  lock_mode: 'module',
  sort_order: 0,
};

interface Lockable {
  lessons: { done: boolean; locked: boolean }[];
}

/**
 * Locks each unfinished lesson that has an unfinished one before it. A lesson that
 * is already done always stays open, even if lessons are added or moved ahead of it.
 */
export function applyLocks(modules: Lockable[], mode: LockMode): void {
  let clear = true;
  for (const module of modules) {
    if (mode === 'module') clear = true;
    for (const lesson of module.lessons) {
      lesson.locked = mode !== 'off' && !lesson.done && !clear;
      if (!lesson.done) clear = false;
    }
  }
}
