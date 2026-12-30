import { siteConfig } from '@/config/site';
import { parseLessonDurationToMinutes } from '@/lib/data/dashboard';

export interface Session {
  id: string;
  slug: string;
  title: string;
  expert: string;
  duration: string;
  scheduledAt: string | null;
}

const stamp = (date: Date): string => date.toISOString().replace(/[-:]|\.\d{3}/g, '');
const escape = (text: string): string => text.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

/** A bare "1" or "2" means hours for webinars. */
export const sessionMinutes = (duration: string): number =>
  /^\d+(\.\d+)?$/.test(duration.trim()) ? Number(duration) * 60 : parseLessonDurationToMinutes(duration) || 60;

/** A calendar entry with a reminder, or null when there is no date. Later versions replace earlier ones. */
export function calendarFile(session: Session): string | null {
  if (!session.scheduledAt) return null;
  const start = new Date(session.scheduledAt);
  const url = `${siteConfig.url}/dashboard/webinars/${session.slug}`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MedUni//Webinars//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${session.id}@meduni`,
    `SEQUENCE:${Math.floor(Date.now() / 60_000)}`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(new Date(start.getTime() + sessionMinutes(session.duration) * 60_000))}`,
    `SUMMARY:${escape(session.title)}`,
    `DESCRIPTION:${escape(`${session.expert}\nJoin from your dashboard: ${url}`)}`,
    `URL:${url}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escape(session.title)}`,
    'TRIGGER:-PT15M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
