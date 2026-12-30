import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { sessionDate } from '@/components/dashboard/overview-content';
import { WebinarDetailContent } from '@/components/dashboard/webinar-detail-content';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot } from '@/lib/data/learner';
import { getWebinarBySlug, withoutPrivateLinks } from '@/lib/data/webinars';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return { title: (await getWebinarBySlug((await params).slug))?.title ?? 'Webinar' };
}

export default async function DashboardWebinarDetailPage({ params }: PageProps): Promise<React.ReactElement> {
  const [{ slug }, user] = await Promise.all([params, requireUser()]);
  const { webinars } = await getLearnerSnapshot(user.id);
  // Drafts are left out of the list, but an admin can still open one to preview it.
  const draft = webinars.some((item) => item.slug === slug) ? null : await getWebinarBySlug(slug);
  const webinar = webinars.find((item) => item.slug === slug) ?? (draft && { ...withoutPrivateLinks(draft), orderId: null, invoiceId: null });
  if (!webinar) notFound();
  return (
    <div className="app-page">
      <Link href="/dashboard/webinars" className="app-back">
        <AppIcon name="back" size={18} />
        Webinars
      </Link>
      <WebinarDetailContent webinar={webinar} when={sessionDate(webinar.scheduledAt)} />
    </div>
  );
}
