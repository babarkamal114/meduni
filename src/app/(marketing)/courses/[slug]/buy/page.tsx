import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CheckoutPage } from '@/components/checkout/checkout-page';
import { getUser } from '@/lib/auth/getUser';
import { courseMinutes, getCatalogueCourse, lessonCount } from '@/lib/data/catalogue';
import { loadProduct } from '@/lib/orders/products';
import { roughTime } from '@/lib/utils/duration';

export const metadata: Metadata = { title: 'Buy this course', robots: { index: false } };

/** Buying without an account. Members use the button on the course page. */
export default async function BuyCoursePage({ params }: { params: Promise<{ slug: string }> }): Promise<React.ReactElement> {
  const { slug } = await params;
  const [course, product, user] = await Promise.all([getCatalogueCourse(slug), loadProduct('course', slug), getUser()]);
  if (!course || !product) notFound();
  if (user || !product.pence || !product.isOnSale) redirect(`/courses/${slug}`);
  const minutes = courseMinutes(course);
  const rows: [string, string][] = [
    [course.modules.length === 1 ? 'Module' : 'Modules', String(course.modules.length)],
    ['Lessons', lessonCount(course.modules.flatMap((module) => module.lessons))],
    ...(minutes ? [['Time', roughTime(minutes)] as [string, string]] : []),
    ['Included', `Every lesson and quiz${course.hasCertificate ? ', and a certificate when you pass the final quiz' : ''}`],
  ];
  return <CheckoutPage kind="course" slug={slug} title={course.title} pence={product.pence} heading="Buy this course" lead="No account needed. Pay once, and we will email you the way in. There is no subscription." rows={rows} />;
}
