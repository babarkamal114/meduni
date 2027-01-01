import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ItemMenu } from '@/components/admin/item-menu';
import { PublishPanel } from '@/components/admin/publish-panel';
import { WebinarForm } from '@/components/admin/webinar-form';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { ticketWarning } from '@/lib/admin/warnings';
import { countEmailRecipients, getAnnouncedAt, getWebinar } from '@/lib/data/admin';
import { getPricingConfig } from '@/lib/data/settings';
import { isZoomConfigured } from '@/lib/integrations/zoom';

export const metadata: Metadata = { title: 'Edit webinar' };

export default async function EditWebinarPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const webinar = await getWebinar(id);
  if (!webinar) notFound();
  const { title, stage, isDraft, tickets, issues } = webinar;
  const viewHref = `/dashboard/webinars/${webinar.slug}`;
  const [{ default_price: defaultPrice }, announcedAt, emailCount] = await Promise.all([getPricingConfig(), getAnnouncedAt(id, viewHref), countEmailRecipients()]);
  const list = stage === 'upcoming' ? '/admin/webinars' : `/admin/webinars?show=${isDraft ? 'draft' : 'past'}`;
  return (
    <div className="app-page">
      <PageHead title={title} back={{ href: list, label: 'Webinars' }}>
        <div className="adm-head-actions">
          <LinkButton href={`/admin/webinars/${id}/attendees#invite`} label="Invite for free" variant="secondary" size="md" />
          <LinkButton href={`/admin/webinars/${id}/attendees`} label={`Attendees (${tickets})`} variant="secondary" size="md" />
          <ItemMenu kind="webinar" id={id} title={title} isDraft={isDraft} viewHref={viewHref} consequence={ticketWarning(tickets)} afterDelete="/admin/webinars" />
        </div>
      </PageHead>
      <WebinarForm webinar={webinar} zoomReady={isZoomConfigured()} defaultPrice={defaultPrice}>
        <PublishPanel kind="webinar" id={id} title={title} isDraft={isDraft} viewHref={viewHref} issues={issues} announcedAt={announcedAt} emailCount={emailCount} />
      </WebinarForm>
    </div>
  );
}
