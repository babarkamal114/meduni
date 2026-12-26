import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getWebinarBySlug, withoutPrivateLinks } from '@/lib/data/webinars';
import { JsonLd } from '@/components/seo/json-ld';
import { getDraftIds } from '@/lib/data/drafts';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { breadcrumbs, describeWebinar, webinarEvent } from '@/lib/seo/schema';
import { getUser } from '@/lib/auth/getUser';
import { getPurchasedWebinarSlugs } from '@/app/dashboard/webinars/actions';
import { WebinarDetailContent } from '@/components/marketing/webinar-detail-content';

interface PageProps {
  params: Promise<{ slug: string }>;
}

const load = cache((slug: string) => getWebinarBySlug(slug));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const webinar = await load(slug);
  if (!webinar) return { title: 'Webinar not found', robots: { index: false } };
  return {
    ...genMetadata({ title: webinar.title, description: describeWebinar(webinar), type: 'article', url: `/webinars/${slug}`, hasOwnImage: true }),
    // Admins and ticket holders can open a draft, but search engines never should.
    robots: (await getDraftIds()).has(webinar.id) ? { index: false } : undefined,
  };
}

export default async function WebinarDetailPage({
  params,
}: PageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const webinar = await load(slug);
  if (!webinar) notFound();

  const [user, purchasedSlugs] = await Promise.all([
    getUser(),
    getPurchasedWebinarSlugs(),
  ]);
  const hasAccess =
    webinar.purchased || purchasedSlugs.includes(slug);
  const isLoggedIn = !!user;

  return (
    <>
      <JsonLd data={[webinarEvent(webinar), breadcrumbs([['Webinars', '/webinars'], [webinar.title, `/webinars/${slug}`]])]} />
      <WebinarDetailContent webinar={withoutPrivateLinks(webinar)} hasAccess={hasAccess} isLoggedIn={isLoggedIn} />
    </>
  );
}
