import { LEAST_PENCE } from '@/lib/orders/paths';
import type { Webinar } from '@/lib/data/webinars';
import { formatDuration } from '@/lib/utils/formatDuration';

/** False for an empty or “TBA” price or length, which is better left out than announced. */
export const isKnown = (value: string): boolean => !/^(tba|tbc)?$/i.test(value.trim()) && !/to be confirmed/i.test(value);

export function formatPrice(price: string): string {
  const value = price.trim().replace(/^£/, '');
  if (!/^\d+(\.\d+)?$/.test(value)) return 'Price to be confirmed';
  return Number(value) === 0 ? 'Free' : `£${value}`;
}

/** Null when there is no price yet, or it is free. */
export function priceInPence(price: string | null | undefined): number | null {
  const value = parseFloat((price ?? '').replace(/[^0-9.]/g, ''));
  return value > 0 ? Math.round(value * 100) : null;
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

/** Whether there is something to pay for: a price, and either a session to come or a replay to watch. */
export function canBuy(webinar: Webinar): boolean {
  return (priceInPence(webinar.price) ?? 0) >= LEAST_PENCE && (webinar.status === 'recorded' ? webinar.hasReplay : isOpen(webinar));
}
