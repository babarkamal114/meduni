import { getUser } from '@/lib/auth/getUser';
import { refuseFor, secondsToWait } from '@/lib/security/rate-limit';
import { createServerClient } from '@/lib/supabase/server';

const TABLES = [
  'webinar_registrations',
  'course_enrolments',
  'invoices',
  'user_lesson_completions',
  'user_quiz_attempts',
  'user_content_quiz_attempts',
  'user_case_study_quiz_attempts',
  'user_module_certifications',
  'user_final_quiz_attempts',
  'course_certificates',
  'quiz_guards',
  'email_preferences',
] as const;

/** Everything held against the signed-in account, as one JSON file. */
export async function GET(): Promise<Response> {
  const user = await getUser();
  if (!user) return new Response('Sign in first', { status: 401 });
  const wait = await secondsToWait('export', user.id);
  if (wait) return refuseFor(wait);

  const supabase = await createServerClient();
  const rows = await Promise.all(
    TABLES.map(async (table) => {
      const { data, error } = await (supabase as any).from(table).select('*').eq('user_id', user.id);
      return [table, error ? { error: 'Could not be read' } : data] as const;
    })
  );
  const { id, email, full_name, email_verified_at } = user;
  const body = { exported_at: new Date().toISOString(), profile: { id, email, full_name, email_verified_at }, ...Object.fromEntries(rows) };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="meduni-my-data.json"' },
  });
}
