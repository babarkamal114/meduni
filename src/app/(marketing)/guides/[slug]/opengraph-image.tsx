import { GUIDES, isPublished } from '@/content/guides';
import { shareImage, shareSize } from '@/lib/seo/share-image';

export const size = shareSize;
export const contentType = 'image/png';
export const alt = 'MedUni';

export default async function Image({ params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  return shareImage(GUIDES.find((guide) => guide.slug === slug && isPublished(guide))?.title ?? 'Study guides', 'Study guide for medical students');
}
