import { getWebinarBySlug } from '@/lib/data/webinars';
import { calendarFile } from '@/lib/utils/calendar';

/** Calendar file for one webinar. Holds public details only, never the join link. */
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await context.params;
  const webinar = await getWebinarBySlug(slug);
  const body = webinar && calendarFile(webinar);
  if (!body) return new Response('Not found', { status: 404 });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${webinar.slug}.ics"`,
    },
  });
}
