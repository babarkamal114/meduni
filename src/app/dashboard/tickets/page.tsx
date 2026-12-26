import type { Metadata } from 'next';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { TicketCard } from '@/components/dashboard/ticket-card';
import { isOpen } from '@/components/marketing/webinar-format';
import { requireUser } from '@/lib/auth/requireUser';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Tickets' };

export default async function DashboardTicketsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const tickets = (await getLearnerSnapshot(user.id)).webinars.filter((webinar) => webinar.purchased);
  const groups = [
    { title: 'Coming up', items: tickets.filter((webinar) => isOpen(webinar)) },
    { title: 'Past sessions', items: tickets.filter((webinar) => !isOpen(webinar)).reverse() },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="app-page">
      <PageHead title="Tickets" text="Your way in to live sessions and replays." />
      {tickets.length === 0 ? (
        <EmptyPanel
          icon="ticket"
          title="No tickets yet"
          text="When you book a webinar, the ticket lands here with its date, calendar link and replay."
          href="/dashboard/webinars"
          label="Browse webinars"
        />
      ) : (
        groups.map((group) => (
          <section key={group.title}>
            <h2 className="app-subhead">{group.title}</h2>
            <ul className="app-tickets">
              {group.items.map((webinar) => (
                <TicketCard key={webinar.id} webinar={webinar} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
