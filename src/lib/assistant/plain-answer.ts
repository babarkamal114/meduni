import { coursePath } from '@/lib/data/catalogue';
import { ukTime, type Knowledge } from './knowledge';
import { TOPICS, type Topic } from './topics';
import type { ChatEvent, ChatLink } from './types';

const SKIP = new Set(
  'a an and are about any as at be been but by can could did do does explain find for from get give had has have hello hey hi how i if in into is it its learn like looking me more my need of on or our please resources revise show so some study tell that the their them there these they this to topic understand us want was we what when where which who why will with would you your meduni patient patients management manage assessment assess time first case cases clinical medicine medical student students course courses webinar webinars session lesson module emergency'.split(' ')
);

/** Different words for the same subject. */
const SAME: Record<string, string[]> = {
  dizziness: ['vertigo', 'dizzy'],
  dizzy: ['vertigo', 'dizziness'],
  vertigo: ['dizziness', 'inner'],
  bppv: ['vertigo', 'inner'],
  hints: ['vertigo'],
  ekg: ['ecg'],
  heart: ['cardiac', 'cardiology', 'ecg'],
  cardiac: ['heart', 'cardiology', 'ecg'],
  cardiology: ['heart', 'cardiac', 'ecg'],
  lung: ['respiratory', 'airway', 'breathing', 'breathless'],
  respiratory: ['lung', 'airway', 'breathing', 'breathless'],
  breathlessness: ['breathless', 'airway', 'lung', 'breathing'],
  asthma: ['airway', 'breathing', 'lung', 'breathless'],
  ear: ['inner'],
  vision: ['eye'],
  ophthalmology: ['eye'],
  sight: ['eye'],
  stomach: ['abdominal'],
  abdomen: ['abdominal'],
  stroke: ['vertigo'],
};

const stem = (word: string): string => word.replace(/ies$/, 'y').replace(/(?<=\w{2}[^s])s$/, '');
const wordsOf = (text: string): string[] => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).map(stem);

function bestTopic(question: string): { topic: Topic; score: number } | null {
  const said = ` ${question.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ')} `;
  let best: { topic: Topic; score: number } | null = null;
  for (const topic of TOPICS) {
    const score = topic.words.filter((word) => said.includes(` ${word} `)).reduce((sum, word) => sum + word.split(' ').length ** 1.5, 0);
    if (score > (best?.score ?? 0)) best = { topic, score };
  }
  return best;
}

function search(question: string, knowledge: Knowledge): ChatLink[] {
  const direct = [...new Set(wordsOf(question).filter((word) => word.length > 1 && !SKIP.has(word)))];
  const near = direct.flatMap((word) => SAME[word] ?? []).map(stem);
  if (!direct.length) return [];
  const score = (title: string, more: string): number => {
    const [inTitle, inMore] = [new Set(wordsOf(title)), new Set(wordsOf(more))];
    return direct.reduce((sum, word) => sum + (inTitle.has(word) ? 4 : inMore.has(word) ? 2 : 0), 0) + near.reduce((sum, word) => sum + (inTitle.has(word) ? 2 : inMore.has(word) ? 1 : 0), 0);
  };
  const found = [
    ...knowledge.webinars.map(({ webinar, link, open }) => ({ link, score: score(link.title, `${webinar.discipline ?? ''} ${webinar.expert} ${(webinar.outcomes ?? []).join(' ')}`) + (open ? 0.5 : 0) })),
    ...knowledge.courses.map(({ course, link }) => ({ link, score: score(link.title, `${course.description} ${course.modules.map((item) => `${item.title} ${item.description}`).join(' ')}`) })),
    ...knowledge.cases.map(({ item, link }) => ({ link, score: score(link.title, `${item.description} ${item.specialty}`) })),
    ...knowledge.guides.map((link) => ({ link, score: score(link.title, '') })),
    ...knowledge.places.filter((link) => /^\/(anatomy|osce)/.test(link.href)).map((link) => ({ link, score: score(link.title, link.note) })),
  ];
  const top = Math.max(...found.map((item) => item.score));
  return found
    .filter((item) => item.score >= Math.max(2, top * 0.4))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((item) => item.link);
}

/** Questions about the person's own account, answered from their own records. */
function personal(question: string, { learner, webinars }: Knowledge): ChatEvent[] | null {
  const said = question.toLowerCase();
  if (!learner || !/\b(my|i|me|mine)\b/.test(said)) return null;
  if (/\b(next (session|webinar)|my (ticket|webinar|session|booking)s?|have i (booked|bought))\b/.test(said)) {
    const own = learner.webinars.filter((webinar) => webinar.purchased);
    const coming = own.filter((webinar) => webinars.some((item) => item.open && item.webinar.id === webinar.id));
    if (!own.length) return [{ type: 'text', text: 'You do not have any tickets yet. These are the sessions you can book:' }, { type: 'links', links: webinars.filter((item) => item.open).slice(0, 3).map((item) => item.link) }];
    return [
      { type: 'text', text: coming.length ? 'You have a ticket for:' : 'You have no live sessions coming up. These are in your webinars:' },
      { type: 'links', links: (coming.length ? coming : own).slice(0, 4).map((webinar) => ({ href: `/dashboard/webinars/${webinar.slug}`, title: webinar.title, note: coming.length && webinar.scheduledAt ? ukTime(webinar.scheduledAt) : 'Open it in your dashboard' })) },
    ];
  }
  if (/\b(my (progress|course|learning)|where (was|did|am) i|carry on|continue|next lesson|what should i do next)\b/.test(said) && !/lock/.test(said)) {
    const { next, lessonsDone, lessonsTotal } = learner;
    const done = `You have finished ${lessonsDone} of ${lessonsTotal} lessons.`;
    if (!next) return [{ type: 'text', text: `${done} Open [your learning](/dashboard/learning) to look back over them.` }];
    return [
      { type: 'text', text: `${done} Next up:` },
      { type: 'links', links: [{ href: `/dashboard/learning/module/${next.module.slug}/lesson/${next.lesson.id}`, title: next.lesson.title, note: next.module.title }] },
    ];
  }
  return null;
}

/** An answer without AI: the member's own records, then our help answers, then a search of what we teach. */
export function plainAnswer(question: string, knowledge: Knowledge): ChatEvent[] {
  const said = question.toLowerCase();
  if (/^\W*(hi|hello|hey|good (morning|afternoon|evening))\W*$/.test(said)) {
    return [{ type: 'text', text: 'Hello. What would you like to know?' }, { type: 'ask', questions: ['What webinars are coming up?', 'Are the courses free?', 'How do refunds work?'] }];
  }
  if (/^\W*(thanks|thank you|cheers|ok|okay|great)\b.{0,15}$/.test(said)) return [{ type: 'text', text: 'You are welcome.' }];

  const own = personal(question, knowledge);
  if (own) return own;

  const topic = bestTopic(question);
  const open = knowledge.webinars.filter((item) => item.open).slice(0, 4);
  if (/\b(upcoming|coming up|next webinars?|what webinars|which webinars|webinars? (are|is) (on|there)|list|all) ?/.test(said) && /webinar|session/.test(said) && (topic?.score ?? 0) < 2) {
    return open.length
      ? [{ type: 'text', text: 'These are the live sessions you can book:' }, { type: 'links', links: open.map((item) => item.link) }]
      : [{ type: 'text', text: 'There are no live sessions on sale right now. The [webinars page](/webinars) has our replays, and new dates go there first.' }];
  }
  if (/\b(what|which|list|show|all|your)\b.*\bcourses?\b|^\W*courses?\b/.test(said) && !/free|cost/.test(said)) {
    const courses = knowledge.courses.slice(0, 4).map((item) => ({ ...item.link, href: item.link.href.startsWith('/dashboard') ? coursePath(item.course.slug) : item.link.href }));
    if (courses.length) return [{ type: 'text', text: 'These are our courses:' }, { type: 'links', links: courses }];
  }

  const found = search(question, knowledge);
  // A clear help question wins. One stray word, such as "group" or "case", does not.
  if (topic && (topic.score >= 2 || !found.length || /\?|\b(how|can|do|is|are|why)\b/.test(said))) {
    return [{ type: 'text', text: topic.topic.answer }, ...(/contact|sign in|confirmation|refund|pay/.test(topic.topic.question) ? [{ type: 'person' } as const] : [])];
  }
  if (found.length) return [{ type: 'text', text: 'This is what we have on that:' }, { type: 'links', links: found }];
  return [
    { type: 'text', text: 'I could not find an answer to that. Try asking in a few plain words, or send your question to the team.' },
    { type: 'person' },
    { type: 'ask', questions: ['What webinars are coming up?', 'How does MedUni work?', 'I cannot sign in'] },
  ];
}
