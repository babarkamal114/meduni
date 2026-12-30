import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';
import { GUIDES, isPublished } from '@/content/guides';
import { getCatalogue } from '@/lib/data/catalogue';
import { getWebinars } from '@/lib/data/webinars';

// Webinars and courses change from the admin area, so this is made fresh each time.
export const dynamic = 'force-dynamic';

const PAGES = [
  '',
  '/webinars',
  '/courses',
  '/guides',
  '/osce-practice',
  '/anatomy',
  '/anatomy/heart',
  '/anatomy/inner-ear',
  '/anatomy/eye',
  '/anatomy/lungs',
  '/exam-success',
  '/how-we-teach',
  '/pricing',
  '/group-bookings',
  '/about',
  '/teach',
  '/faq',
  '/contact',
  '/privacy',
  '/terms',
  '/cookies',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [webinars, { courses }] = await Promise.all([getWebinars(), getCatalogue()]);
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({ url: `${siteConfig.url}${path}`, lastModified });
  return [
    ...PAGES.map((path) => entry(path)),
    ...webinars.map((webinar) => entry(`/webinars/${webinar.slug}`)),
    ...courses.map((course) => entry(`/courses/${course.slug}`)),
    ...GUIDES.filter(isPublished).map((guide) => entry(`/guides/${guide.slug}`, guide.updated)),
  ];
}
