import { getWebinarBySlug } from '@/lib/data/webinars';
import { shareImage, shareSize } from '@/lib/seo/share-image';

export const size = shareSize;
export const contentType = 'image/png';
export const alt = 'MedUni';

export default async function Image({ params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  const webinar = await getWebinarBySlug(slug);
  return shareImage(webinar?.title ?? 'Live clinical webinars', webinar?.status === 'recorded' ? 'Webinar replay for medical students' : 'Live webinar for medical students');
}
