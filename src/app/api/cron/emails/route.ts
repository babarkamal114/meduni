import { timingSafeEqual } from 'crypto';
import { clearOldLogs, sendReminders } from '@/lib/email/workflows';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Sends webinar reminders. A timer calls this every 10 minutes with the secret. See docs/emails.md. */
export async function GET(request: Request): Promise<Response> {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return Response.json({ error: 'Set CRON_SECRET first.' }, { status: 503 });
  const [given, right] = [Buffer.from(request.headers.get('authorization') ?? ''), Buffer.from(`Bearer ${secret}`)];
  if (given.length !== right.length || !timingSafeEqual(given, right)) return Response.json({ error: 'Wrong secret.' }, { status: 401 });
  try {
    const result = await sendReminders();
    await clearOldLogs();
    return Response.json(result);
  } catch (error) {
    console.error('[cron] Reminders failed:', error);
    return Response.json({ error: 'Reminders failed.' }, { status: 500 });
  }
}

export const POST = GET;
