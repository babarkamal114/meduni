import { siteConfig } from '@/config/site';
import type { CatalogueCourse } from '@/lib/data/catalogue';
import type { Webinar } from '@/lib/data/webinars';

const CONTEXT = 'https://schema.org';
const at = (path: string): string => `${siteConfig.url}${path}`;
const ORGANISATION = { '@id': at('/#organisation') };

/** Cuts at a word, so a description never ends mid-word in search results. */
function clip(text: string, max = 155): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '')}…`;
}

export function organisation(): object {
  const { company, contactEmail, name, url, description } = siteConfig;
  return {
    '@context': CONTEXT,
    '@type': 'EducationalOrganization',
    ...ORGANISATION,
    name,
    legalName: company.name,
    url,
    logo: at('/images/certificate-logo.png'),
    description,
    email: contactEmail,
    identifier: { '@type': 'PropertyValue', name: 'Companies House number', value: company.number },
    address: { '@type': 'PostalAddress', streetAddress: 'Maliks, Llanfarian', addressLocality: 'Aberystwyth', postalCode: 'SY23 4ES', addressCountry: 'GB' },
  };
}

export function website(): object {
  return { '@context': CONTEXT, '@type': 'WebSite', name: siteConfig.name, url: siteConfig.url, inLanguage: 'en-GB', publisher: ORGANISATION };
}

export function breadcrumbs(trail: [name: string, path: string][]): object {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: trail.map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: at(path) })),
  };
}

export function describeWebinar(webinar: Webinar): string {
  const kind = webinar.status === 'recorded' ? 'Webinar replay' : 'Live webinar';
  const covers = webinar.outcomes?.length ? ` Covers: ${webinar.outcomes.join('; ')}.` : ' For medical students, with the replay included.';
  return clip(`${kind} for medical students${webinar.expert ? ` with ${webinar.expert}` : ''}.${covers}`);
}

/** Only for sessions with a date. Google does not show online events specially, but other services read this. */
export function webinarEvent(webinar: Webinar): object | null {
  if (!webinar.scheduledAt || webinar.status === 'recorded') return null;
  const hours = Number.parseFloat(webinar.duration) || 1;
  const price = webinar.price.trim().replace(/^£/, '');
  return {
    '@context': CONTEXT,
    '@type': 'EducationEvent',
    name: webinar.title,
    description: describeWebinar(webinar),
    startDate: new Date(webinar.scheduledAt).toISOString(),
    endDate: new Date(new Date(webinar.scheduledAt).getTime() + hours * 3_600_000).toISOString(),
    eventAttendanceMode: `${CONTEXT}/OnlineEventAttendanceMode`,
    eventStatus: `${CONTEXT}/EventScheduled`,
    location: { '@type': 'VirtualLocation', url: at(`/webinars/${webinar.slug}`) },
    organizer: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
    ...(webinar.expert && { performer: { '@type': 'Person', name: webinar.expert.split(',')[0] } }),
    ...(/^\d+(\.\d+)?$/.test(price) && {
      offers: { '@type': 'Offer', price, priceCurrency: 'GBP', availability: `${CONTEXT}/InStock`, url: at(`/webinars/${webinar.slug}`) },
    }),
  };
}

export const describeCourse = (course: CatalogueCourse): string =>
  clip(`${course.description ? `${course.description.replace(/\.?$/, '.')} ` : ''}${course.pence ? 'An' : 'A free'} online course for medical students covering ${course.modules.map((module) => module.title).join(', ')}.`);

function courseFacts(course: CatalogueCourse): object {
  return {
    '@type': 'Course',
    name: course.title,
    description: describeCourse(course),
    url: at(`/courses/${course.slug}`),
    provider: { '@type': 'Organization', name: siteConfig.name, sameAs: siteConfig.url },
    isAccessibleForFree: !course.pence,
    offers: { '@type': 'Offer', price: (course.pence / 100).toFixed(2), priceCurrency: 'GBP', category: course.pence ? 'Paid' : 'Free', url: at(`/courses/${course.slug}`) },
    inLanguage: 'en-GB',
    syllabusSections: course.modules.map((module) => ({ '@type': 'Syllabus', name: module.title, ...(module.description && { description: module.description }) })),
  };
}

export const courseSchema = (course: CatalogueCourse): object => ({ '@context': CONTEXT, ...courseFacts(course) });

export function courseList(courses: CatalogueCourse[]): object {
  return {
    '@context': CONTEXT,
    '@type': 'ItemList',
    itemListElement: courses.map((course, index) => ({ '@type': 'ListItem', position: index + 1, url: at(`/courses/${course.slug}`) })),
  };
}

interface ArticleFacts {
  title: string;
  description: string;
  path: string;
  published: string;
  updated: string;
  reviewer?: { name: string; role: string } | null;
}

export function article({ title, description, path, published, updated, reviewer }: ArticleFacts): object {
  return {
    '@context': CONTEXT,
    '@type': 'Article',
    headline: title,
    description,
    mainEntityOfPage: at(path),
    datePublished: published,
    dateModified: updated,
    inLanguage: 'en-GB',
    author: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
    publisher: { '@type': 'Organization', name: siteConfig.name, logo: { '@type': 'ImageObject', url: at('/images/certificate-logo.png') } },
    ...(reviewer && { editor: { '@type': 'Person', name: reviewer.name, jobTitle: reviewer.role } }),
  };
}
