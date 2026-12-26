/**
 * Keeps one person, or a script, from running up the AI bill. The counts live in this
 * server's memory, so also set a monthly limit in the OpenAI account.
 */
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const AI_PER_DAY_FOR_EVERYONE = 3000;

interface Count {
  recent: number[];
  dayStart: number;
  ai: number;
}

const counts = new Map<string, Count>();
let everyone = { dayStart: 0, ai: 0 };

function countFor(who: string, now: number): Count {
  if (counts.size > 5000) for (const [key, value] of counts) if (now - value.dayStart > DAY) counts.delete(key);
  let count = counts.get(who);
  if (!count || now - count.dayStart > DAY) {
    count = { recent: count?.recent ?? [], dayStart: now, ai: 0 };
    counts.set(who, count);
  }
  return count;
}

/** False when someone is sending faster than a person would. */
export function mayAsk(who: string, now = Date.now()): boolean {
  const count = countFor(who, now);
  count.recent = count.recent.filter((time) => now - time < MINUTE);
  if (count.recent.length >= 12) return false;
  count.recent.push(now);
  return true;
}

/** False once the day's AI answers are used up. The plain answers carry on working. */
export function mayUseAi(who: string, isMember: boolean, now = Date.now()): boolean {
  const count = countFor(who, now);
  if (now - everyone.dayStart > DAY) everyone = { dayStart: now, ai: 0 };
  if (count.ai >= (isMember ? 100 : 25) || everyone.ai >= AI_PER_DAY_FOR_EVERYONE) return false;
  count.ai += 1;
  everyone.ai += 1;
  return true;
}
