import { createAdminClient } from '@/lib/supabase/admin';

export interface Enrolment {
  id: string;
  user_id: string;
  course_id: string;
  stripe_payment_intent_id: string | null;
  created_at: string;
}

/** True until the paid courses migration has been run on this database. */
export const isNotThere = (error: { code?: string } | null): boolean => ['42P01', 'PGRST205', '42703', 'PGRST204'].includes(error?.code ?? '');

const table = (): any => (createAdminClient() as any).from('course_enrolments');

export async function enrolmentsOf(userId: string): Promise<Enrolment[]> {
  const { data, error } = await table().select('*').eq('user_id', userId);
  if (error && !isNotThere(error)) throw new Error(`Could not read courses bought: ${error.message}`);
  return data ?? [];
}

/** Everyone with a course, or with any course. */
export async function listEnrolments(courseId?: string): Promise<Enrolment[]> {
  const found: Enrolment[] = [];
  for (let from = 0; ; from += 1000) {
    const query = table().select('*').order('id').range(from, from + 999);
    const { data, error } = await (courseId ? query.eq('course_id', courseId) : query);
    if (error && !isNotThere(error)) throw new Error(`Could not read enrolments: ${error.message}`);
    found.push(...(data ?? []));
    if ((data ?? []).length < 1000) return found;
  }
}

/** Opens a course to someone. Fine to call twice. */
export async function enrol(userId: string, courseId: string, paymentId?: string | null): Promise<{ error: string | null; isNew: boolean }> {
  const { error } = await table().insert({ user_id: userId, course_id: courseId, ...(paymentId && { stripe_payment_intent_id: paymentId }) });
  if (error?.code === '23505') return { error: null, isNew: false };
  return { error: error?.message ?? null, isNew: !error };
}
