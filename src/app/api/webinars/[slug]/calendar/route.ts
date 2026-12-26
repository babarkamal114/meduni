import { parseLessonDurationToMinutes } from '@/lib/data/dashboard';
import { getWebinarBySlug } from '@/lib/data/webinars';
import { siteConfig } from '@/config/site';

const stamp = (date: Date): string => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string): string => text.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** Calendar file for one webinar. Holds public details only, never the join link. */
export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await context.params;
  const webinar = await getWebinarBySlug(slug);
  if (!webinar?.scheduledAt) return new Response('Not found', { status: 404 });

  const start = new Date(webinar.scheduledAt);
  const minutes = parseLessonDurationToMinutes(webinar.duration);
  // A bare "1" or "2" means hours for webinars.
  const length = /^\d+(\.\d+)?$/.test(webinar.duration.trim()) ? Number(webinar.duration) * 60 : minutes || 60;
  const url = `${siteConfig.url.replace(/\/$/, '')}/dashboard/webinars/${webinar.slug}`;

  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MedUni//Webinars//EN',
    'BEGIN:VEVENT',
    `UID:${webinar.id}@meduni`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + length * 60_000))}`,
    `SUMMARY:${escape(webinar.title)}`,
    `DESCRIPTION:${escape(`${webinar.expert}\nJoin from your dashboard: ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(webinar.title)}`,
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${webinar.slug}.ics"`,
    },
  });
}
