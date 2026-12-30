import { formatPrice, isOpen } from '@/components/marketing/webinar-format';
import { GUIDES, isPublished } from '@/content/guides';
import { parseDocument, plainText } from '@/lib/content/document';
import { casePath, coursePath, entryHref, getCatalogue, type CatalogueCase, type CatalogueCourse } from '@/lib/data/catalogue';
import { priceLabel } from '@/lib/orders/paths';
import { findLesson, getLearnerSnapshot, type LearnerSnapshot } from '@/lib/data/learner';
import { getLessonById } from '@/lib/data/learning';
import { getWebinars, type Webinar } from '@/lib/data/webinars';
import { MEMBER_PLACES, PUBLIC_PLACES } from './topics';
import type { ChatLink } from './types';

export interface Knowledge {
  webinars: { webinar: Webinar; link: ChatLink; open: boolean }[];
  courses: { course: CatalogueCourse; link: ChatLink }[];
  cases: { item: CatalogueCase; link: ChatLink }[];
  guides: ChatLink[];
  places: ChatLink[];
  learner: LearnerSnapshot | null;
  /** Every address an answer may link to. */
  links: Map<string, ChatLink>;
}

export const ukTime = (value: string | number): string =>
  `${new Date(value).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} UK time`;

/** Published things only. Joining links, lesson text and quiz answers are never read here. */
export async function readKnowledge(userId: string | null): Promise<Knowledge> {
  const [allWebinars, catalogue, learner] = await Promise.all([getWebinars(), getCatalogue(), userId ? getLearnerSnapshot(userId) : null]);
  const isMember = Boolean(userId);
  const webinars = allWebinars
    .filter((webinar) => isOpen(webinar) || webinar.status === 'recorded')
    .map((webinar) => {
      const open = isOpen(webinar);
      const when = open ? (webinar.scheduledAt ? ukTime(webinar.scheduledAt) : 'Date to be confirmed') : 'Replay';
      return { webinar, open, link: { href: `/webinars/${webinar.slug}`, title: webinar.title, note: `${when}, ${formatPrice(webinar.price).replace(/^P/, 'p')}` } };
    })
    .sort((a, b) => Number(b.open) - Number(a.open));
  const courses = catalogue.courses.map((course) => ({
    course,
    link: { href: isMember ? coursePath(course.slug) : `/courses/${course.slug}`, title: course.title, note: `${course.pence ? `Course, ${priceLabel(course.pence)}` : 'Free course'}, ${course.lessons} ${course.lessons === 1 ? 'lesson' : 'lessons'}` },
  }));
  const cases = catalogue.cases.map((item) => ({
    item,
    link: { href: entryHref(casePath(item.id), isMember), title: item.title, note: ['Case study', item.time].filter(Boolean).join(', ') },
  }));
  const guides = GUIDES.filter(isPublished).map((guide) => ({ href: `/guides/${guide.slug}`, title: guide.title, note: 'Study guide' }));
  const places = [...PUBLIC_PLACES, ...MEMBER_PLACES].map((place) => ({ href: place.href, title: place.title, note: place.about }));
  const all = [...webinars.map((item) => item.link), ...courses.map((item) => item.link), ...cases.map((item) => item.link), ...guides, ...places];
  return { webinars, courses, cases, guides, places, learner, links: new Map(all.map((link) => [link.href, link])) };
}

export interface OpenPage {
  /** What the assistant is told about the page. */
  about: string;
  isQuiz: boolean;
}

/** What the person is looking at. A lesson's text is only read once this learner has opened it. */
export async function readPage(path: string, userId: string | null): Promise<OpenPage> {
  const lessonId = path.match(/^\/dashboard\/learning\/module\/[^/]+\/lesson\/([\w-]+)$/)?.[1];
  if (/^\/dashboard\/learning\/course\/[^/]+\/final-quiz$/.test(path)) return { about: 'They are on the final quiz of a course.', isQuiz: true };
  if (!lessonId || !userId) return { about: `They are on the page ${path}.`, isQuiz: false };
  const place = await findLesson(userId, lessonId);
  if (!place) return { about: 'They are on a lesson page.', isQuiz: false };
  const { course, module: parent, lesson } = place;
  const title = `They have the lesson "${lesson.title}" open, in the module "${parent.title}" of the course "${course.title}".`;
  if (lesson.locked) return { about: `${title} It is locked until they ${place.course.needsBuying ? 'buy the course' : 'finish the lesson before it'}.`, isQuiz: false };
  if (lesson.isQuiz) return { about: `${title} It is a quiz.`, isQuiz: true };
  const found = await getLessonById(lessonId, userId);
  const words = found ? plainText(parseDocument(found.lesson.body)).replace(/\s+/g, ' ').trim() : '';
  return { about: `${title}${words ? `\nThe text of the lesson:\n"""\n${words.slice(0, 7000)}\n"""` : ''}`, isQuiz: false };
}
