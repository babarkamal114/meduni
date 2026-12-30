import { headers } from 'next/headers';
import { z } from 'zod';
import { siteConfig } from '@/config/site';
import { aiAnswer, hasAi } from '@/lib/assistant/ai-answer';
import { readKnowledge, readPage } from '@/lib/assistant/knowledge';
import { plainAnswer } from '@/lib/assistant/plain-answer';
import { urgentReply } from '@/lib/assistant/safety';
import { MAX_QUESTION, MAX_TURNS, type ChatEvent } from '@/lib/assistant/types';
import { getUser } from '@/lib/auth/getUser';
import { addressIn } from '@/lib/security/address';
import { secondsToWait } from '@/lib/security/rate-limit';

export const maxDuration = 45;

const Body = z.object({
  message: z.string().trim().min(1).max(MAX_QUESTION),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000).transform((text) => text.slice(0, 1500)) }))
    .max(MAX_TURNS)
    .default([]),
  path: z.string().max(200).regex(/^\/[\w\-/.]*$/).catch('/'),
});

/** False once the day's AI answers are used up. The plain answers carry on working. */
const mayUseAi = async (who: string, isMember: boolean): Promise<boolean> => !(await secondsToWait(isMember ? 'aiMember' : 'aiVisitor', who)) && !(await secondsToWait('aiEveryone', 'all'));

const refuse = (error: string, status: number): Response => Response.json({ error }, { status });

function reply(events: AsyncIterable<ChatEvent> | ChatEvent[], onCancel?: () => void): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of events) controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        controller.close();
      } catch {
        // The reader has gone.
      }
    },
    cancel: onCancel,
  });
  return new Response(stream, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' } });
}

export async function POST(request: Request): Promise<Response> {
  const head = await headers();
  // Only our own pages may use this, so another site cannot spend our AI budget.
  const origin = head.get('origin');
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== head.get('host')) && origin !== siteConfig.url) return refuse('This only works on our own site.', 403);

  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return refuse(`Please ask in ${MAX_QUESTION} characters or fewer.`, 400);
  const { message, history, path } = body.data;

  const urgent = urgentReply(message);
  if (urgent) return reply(urgent);

  const user = await getUser();
  const who = user?.id ?? addressIn(head);
  if (await secondsToWait('chat', who)) return refuse('You are sending messages very quickly. Please wait a minute and try again.', 429);

  const stop = new AbortController();
  request.signal.addEventListener('abort', () => stop.abort());

  async function* answer(): AsyncGenerator<ChatEvent> {
    let hasStarted = false;
    try {
      const [knowledge, page] = await Promise.all([readKnowledge(user?.id ?? null), readPage(path, user?.id ?? null)]);
      if (hasAi() && (await mayUseAi(who, Boolean(user)))) {
        try {
          for await (const event of aiAnswer({ message, history, knowledge, page, signal: stop.signal })) {
            hasStarted = true;
            yield event;
          }
          yield { type: 'end' };
          return;
        } catch (error) {
          if (stop.signal.aborted) return;
          console.error('[assistant] AI answer failed:', error instanceof Error ? error.message : error);
          if (hasStarted) {
            yield { type: 'text', text: '\n\nThe answer was cut short. Please ask again.' };
            yield { type: 'end' };
            return;
          }
        }
      }
      yield* plainAnswer(message, knowledge);
    } catch (error) {
      console.error('[assistant] failed:', error);
      yield { type: 'text', text: 'Something went wrong on our side. Please try again, or send your question to the team.' };
      yield { type: 'person' };
    }
    yield { type: 'end' };
  }
  return reply(answer(), () => stop.abort());
}
