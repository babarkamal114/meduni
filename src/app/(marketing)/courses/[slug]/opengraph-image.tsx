import { getCatalogueCourse } from '@/lib/data/catalogue';
import { shareImage, shareSize } from '@/lib/seo/share-image';

export const size = shareSize;
export const contentType = 'image/png';
export const alt = 'MedUni';

export default async function Image({ params }: { params: Promise<{ slug: string }> }): Promise<Response> {
  const { slug } = await params;
  const course = await getCatalogueCourse(slug);
  return shareImage(course?.title ?? 'Clinical courses', course?.pence ? 'Online course for medical students' : 'Free course for medical students');
}
