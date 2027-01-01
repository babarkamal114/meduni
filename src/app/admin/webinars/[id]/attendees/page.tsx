import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Attendees } from '@/components/admin/attendees';
import { PageHead } from '@/components/dashboard/page-head';
import { getWebinar, listAttendees } from '@/lib/data/admin';
import { ukDateTime } from '@/lib/utils/uk-time';

export const metadata: Metadata = { title: 'Attendees' };

export default async function AttendeesPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const webinar = await getWebinar(id);
  if (!webinar) notFound();
  const attendees = await listAttendees(id);
  const paid = attendees.filter((person) => person.paymentId).length;
  const count = attendees.length;
  return (
    <div className="app-page">
      <PageHead
        title={`${count.toLocaleString('en-GB')} ${count === 1 ? 'attendee' : 'attendees'}`}
        text={[webinar.title, webinar.scheduledAt ? ukDateTime(webinar.scheduledAt) : '', count ? `${paid} paid by card, ${count - paid} free` : ''].filter(Boolean).join(', ')}
        back={{ href: `/admin/webinars/${id}/edit`, label: 'Edit webinar' }}
      />
      <Attendees id={id} isDraft={webinar.isDraft} attendees={attendees} />
    </div>
  );
}
