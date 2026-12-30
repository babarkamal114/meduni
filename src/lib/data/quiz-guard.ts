import { createAdminClient } from '@/lib/supabase/admin';

/** What leaving a quiz has led to so far. */
export interface QuizGuard {
  /** They have had their one warning. */
  isWarned: boolean;
  /** When the quiz opens again, or null when it is open. */
  lockedUntil: string | null;
}

interface Row {
  quiz_id: string;
  leaves: number;
  last_left_at: string;
  locked_until: string | null;
}

const DAY = 24 * 60 * 60_000;
const CLEAR: QuizGuard = { isWarned: false, lockedUntil: null };
const db = (): any => createAdminClient();

function toGuard(row: Row | null, now = Date.now()): QuizGuard {
  if (!row) return CLEAR;
  if (row.locked_until) return new Date(row.locked_until).getTime() > now ? { isWarned: true, lockedUntil: row.locked_until } : CLEAR;
  return { isWarned: row.leaves > 0 && now - new Date(row.last_left_at).getTime() < DAY, lockedUntil: null };
}

export async function readQuizGuard(userId: string, quizId: string): Promise<QuizGuard> {
  const { data, error } = await db().from('quiz_guards').select('*').eq('user_id', userId).eq('quiz_id', quizId).maybeSingle();
  // Quizzes carry on working if the quiz guard migration has not been run.
  if (error) console.error('[quiz] The lock could not be read:', error.message);
  return toGuard(data);
}

/** Counts one leave. The second within 24 hours locks the quiz. */
export async function recordQuizLeave(userId: string, quizId: string, leaveId: string): Promise<QuizGuard> {
  const { data, error } = await db().rpc('record_quiz_leave', { p_user_id: userId, p_quiz_id: quizId, p_leave_id: leaveId });
  if (error) {
    console.error('[quiz] Leaving was not recorded:', error.message);
    return { isWarned: true, lockedUntil: null };
  }
  return toGuard(Array.isArray(data) ? data[0] : data);
}

export async function listLockedQuizzes(userId: string): Promise<{ quizId: string; until: string }[]> {
  const { data } = await db().from('quiz_guards').select('*').eq('user_id', userId).gt('locked_until', new Date().toISOString());
  return ((data ?? []) as Row[]).map((row) => ({ quizId: row.quiz_id, until: row.locked_until! }));
}

/** Opens a quiz again and clears the warning. */
export async function clearQuizGuard(userId: string, quizId: string): Promise<{ error: string | null }> {
  const { error } = await db().from('quiz_guards').delete().eq('user_id', userId).eq('quiz_id', quizId);
  return { error: error?.message ?? null };
}
