import type { Webinar } from '@/lib/data/webinars';
import { formatDuration } from '@/lib/utils/formatDuration';

export function formatPrice(price: string): string {
  const value = price.trim().replace(/^£/, '');
  if (!/^\d+(\.\d+)?$/.test(value)) return 'Price to be confirmed';
  return Number(value) === 0 ? 'Free' : `£${value}`;
}

export function formatLength(duration: string): string {
  return duration.trim().toUpperCase() === 'TBA' ? 'Length to be confirmed' : formatDuration(duration);
}

const GRACE_MS = 4 * 60 * 60 * 1000;

/** Live now, or still to come. Leaves out sessions marked upcoming whose date has passed. */
export function isOpen(webinar: Webinar, now = Date.now()): boolean {
  if (webinar.status === 'live') return true;
  if (webinar.status !== 'upcoming') return false;
  return !webinar.scheduledAt || new Date(webinar.scheduledAt).getTime() + GRACE_MS > now;
}
