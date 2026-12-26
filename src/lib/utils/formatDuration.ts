/**
 * Formats a duration string for display: "1" → "1 hour", "2" → "2 hours".
 * Non-numeric values (e.g. "TBA", "90 min") are returned as-is.
 */
export function formatDuration(duration: string): string {
  const trimmed = duration.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return duration;
  const num = parseFloat(trimmed);
  return num === 1 ? '1 hour' : `${num} hours`;
}

/** How long a webinar runs, from however its length was typed. 90 minutes when it is not known. */
export function sessionMinutes(duration: string | null | undefined): number {
  if (!duration) return 90;
  const normalized = duration.toLowerCase().trim();

  const hourMatch = normalized.match(/(\d+(?:\.\d+)?)\s*h/);
  if (hourMatch) {
    const hours = Number.parseFloat(hourMatch[1]);
    if (!Number.isNaN(hours) && hours > 0) return Math.max(15, Math.round(hours * 60));
  }

  const minuteMatch = normalized.match(/(\d+)\s*m/);
  if (minuteMatch) {
    const minutes = Number.parseInt(minuteMatch[1], 10);
    if (!Number.isNaN(minutes) && minutes > 0) return Math.max(15, minutes);
  }

  // A bare small number is hours: older webinars are saved as just "2".
  if (/^\d+(\.\d+)?$/.test(normalized) && Number(normalized) > 0 && Number(normalized) <= 12) {
    return Math.max(15, Math.round(Number(normalized) * 60));
  }

  const numberMatch = normalized.match(/(\d+(?:\.\d+)?)/);
  if (numberMatch) {
    const value = Number.parseFloat(numberMatch[1]);
    if (!Number.isNaN(value) && value > 0) {
      if (normalized.includes('hour')) return Math.max(15, Math.round(value * 60));
      return Math.max(15, Math.round(value));
    }
  }

  return 90;
}
