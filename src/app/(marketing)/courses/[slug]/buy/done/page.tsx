import type { Metadata } from 'next';
import { DoneView } from '@/components/checkout/done-view';

export const metadata: Metadata = { title: 'Your course', robots: { index: false } };

export default async function CourseDonePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ order?: string }> }): Promise<React.ReactElement> {
  const [{ slug }, { order }] = await Promise.all([params, searchParams]);
  return <DoneView kind="course" slug={slug} order={order ?? ''} />;
}
