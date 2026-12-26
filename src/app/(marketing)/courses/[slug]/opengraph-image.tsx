import { getCatalogueCourse } from '@/lib/data/catalogue';
import { shareImage, shareSize } from '@/lib/seo/share-image';

export const size = shareSize;
export const contentType = 'image/png';
export const alt = 'MedUni';

export default async function Image({ params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  return shareImage((await getCatalogueCourse(slug))?.title ?? 'Clinical courses', 'Free course for medical students');
}
