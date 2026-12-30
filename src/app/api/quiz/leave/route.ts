import { z } from 'zod';
import { getUser } from '@/lib/auth/getUser';
import { recordQuizLeave } from '@/lib/data/quiz-guard';

const id = z.string().min(1).max(64).regex(/^[\w-]+$/);
const body = z.object({ quizId: id, leaveId: id });

/** Called by the quiz page when the learner goes to another tab or app. A plain address, so it still arrives from a hidden tab. */
export async function POST(request: Request): Promise<Response> {
  const user = await getUser();
  if (!user) return Response.json({ error: 'Sign in first' }, { status: 401 });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Which quiz?' }, { status: 400 });
  return Response.json(await recordQuizLeave(user.id, parsed.data.quizId, parsed.data.leaveId));
}
