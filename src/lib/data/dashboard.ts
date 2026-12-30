import { createAdminClient } from '@/lib/supabase/admin';
import {
  getWebinars,
  getPurchasedWebinarSlugsForUser,
  withPurchased,
  type Webinar,
} from '@/lib/data/webinars';

/**
 * Parse lesson duration string to minutes. Supports "15 min", "90 min", "1 hour", "1.5 hours", "1", "TBA".
 */
export function parseLessonDurationToMinutes(duration: string | null): number {
  if (!duration || !duration.trim()) return 0;
  const s = duration.trim().toLowerCase();
  if (s === 'tba' || s === '') return 0;
  const minMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:min|mins?|minutes?\.?)$/);
  if (minMatch) return Math.round(parseFloat(minMatch[1]));
  const hourMatch = s.match(/^(\d+(?:\.\d+)?)\s*(?:hr|hrs|hour|hours?\.?)$/);
  if (hourMatch) return Math.round(parseFloat(hourMatch[1]) * 60);
  const numOnly = /^(\d+(?:\.\d+)?)$/.exec(s);
  if (numOnly) {
    const n = parseFloat(numOnly[1]);
    return n <= 30 ? n : Math.round(n * 60);
  }
  return 0;
}

export interface DashboardStats {
  webinarsAttended: number;
  learningHoursLabel: string;
  quizAveragePercent: number | null;
  activeTickets: number;
  activeTicketsUpcoming?: number;
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
  const supabase = createAdminClient();

  const [regResult, completionsResult, lessonRows, quizAttempts, contentQuizAttempts, regsForActive] =
    await Promise.all([
      supabase
        .from('webinar_registrations')
        .select('id')
        .eq('user_id', userId),
      supabase
        .from('user_lesson_completions')
        .select('lesson_id')
        .eq('user_id', userId),
      supabase.from('learning_lessons').select('id, duration'),
      supabase
        .from('user_quiz_attempts')
        .select('score_percent')
        .eq('user_id', userId),
      supabase
        .from('user_content_quiz_attempts')
        .select('score_percent')
        .eq('user_id', userId),
      supabase
        .from('webinar_registrations')
        .select('webinar_id')
        .eq('user_id', userId),
    ]);

  const webinarsAttended = (regResult.data ?? []).length;

  const completedLessonIds = new Set((completionsResult.data ?? []).map((r: { lesson_id: string }) => r.lesson_id));
  const lessonsById = new Map(
    (lessonRows.data ?? []).map((l: { id: string; duration: string | null }) => [l.id, l.duration])
  );
  let totalMinutes = 0;
  completedLessonIds.forEach((id) => {
    totalMinutes += parseLessonDurationToMinutes(lessonsById.get(id) ?? null);
  });
  const learningHours = totalMinutes / 60;
  const learningHoursLabel =
    learningHours === 0 ? '0h' : learningHours % 1 === 0 ? `${learningHours}h` : `${learningHours.toFixed(1)}h`;

  const lessonScores = (quizAttempts.data ?? []).map((a: { score_percent: number }) => a.score_percent);
  const contentScores = (contentQuizAttempts.data ?? []).map((a: { score_percent: number }) => a.score_percent);
  const allScores = [...lessonScores, ...contentScores];
  const quizAveragePercent =
    allScores.length > 0
      ? Math.round(allScores.reduce((s, n) => s + n, 0) / allScores.length)
      : null;

  let activeTickets = 0;
  let activeTicketsUpcoming = 0;
  const regWebinarIds = (regsForActive.data ?? []).map((r: { webinar_id: string }) => r.webinar_id);
  if (regWebinarIds.length > 0) {
    const { data: webinars } = await supabase
      .from('webinars')
      .select('id, status')
      .in('id', regWebinarIds);
    (webinars ?? []).forEach((w: { status: string }) => {
      if (w.status === 'live' || w.status === 'upcoming') {
        activeTickets++;
        if (w.status === 'upcoming') activeTicketsUpcoming++;
      }
    });
  }

  return {
    webinarsAttended,
    learningHoursLabel,
    quizAveragePercent,
    activeTickets,
    activeTicketsUpcoming,
  };
}

export async function getUpcomingWebinarsForDashboard(
  userId: string,
  limit = 5
): Promise<Webinar[]> {
  const [webinars, purchasedSlugs] = await Promise.all([
    getWebinars(),
    getPurchasedWebinarSlugsForUser(userId),
  ]);
  const webinarsWithPurchased = withPurchased(webinars, purchasedSlugs);
  const upcoming = webinarsWithPurchased
    .filter((w) => w.status === 'live' || w.status === 'upcoming')
    .sort((a, b) => {
      if (!a.scheduledAt && !b.scheduledAt) return 0;
      if (!a.scheduledAt) return 1;
      if (!b.scheduledAt) return -1;
      return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    })
    .slice(0, limit);
  return upcoming;
}
