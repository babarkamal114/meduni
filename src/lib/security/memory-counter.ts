interface Count {
  hits: number;
  resetsAt: number;
}

const counts = new Map<string, Count>();
const MOST_KEYS = 20_000;

/**
 * Counts one try in this server's memory. Gives 0 when it is allowed, or the seconds left to wait.
 * Each server counts for itself, so this is a first brake and not the whole limit.
 */
export function countInMemory(key: string, most: number, seconds: number, now = Date.now()): number {
  if (counts.size >= MOST_KEYS) {
    for (const [old, count] of counts) if (count.resetsAt <= now) counts.delete(old);
    // Still full, so this is a flood from many addresses. Forget the oldest rather than run out of memory.
    for (const old of counts.keys()) {
      if (counts.size < MOST_KEYS) break;
      counts.delete(old);
    }
  }
  let count = counts.get(key);
  if (!count || count.resetsAt <= now) {
    count = { hits: 0, resetsAt: now + seconds * 1000 };
    counts.set(key, count);
  }
  count.hits += 1;
  return count.hits <= most ? 0 : Math.max(1, Math.ceil((count.resetsAt - now) / 1000));
}
