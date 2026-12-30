import type { Metadata } from 'next';
import Link from 'next/link';
import { AppIcon } from '@/components/dashboard/app-icon';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { TicketCard } from '@/components/dashboard/ticket-card';
import { isOpen } from '@/components/marketing/webinar-format';
import { requireUser } from '@/lib/auth/requireUser';
import { ukDate } from '@/lib/utils/uk-time';
import { getLearnerSnapshot } from '@/lib/data/learner';

export const metadata: Metadata = { title: 'Tickets' };

export default async function DashboardTicketsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { webinars, courses } = await getLearnerSnapshot(user.id);
  const tickets = webinars.filter((webinar) => webinar.purchased);
  const bought = courses.filter((course) => course.bought?.isPaid);
  const groups = [
    { title: 'Coming up', items: tickets.filter((webinar) => isOpen(webinar)) },
    { title: 'Past sessions', items: tickets.filter((webinar) => !isOpen(webinar)).reverse() },
  ].filter((group) => group.items.length > 0);

  return (
    <div className="app-page">
      <PageHead title="Tickets" text="Your way in to live sessions and replays, and the courses you have bought." />
      {tickets.length + bought.length === 0 ? (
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
      {bought.length ? (
        <section>
          <h2 className="app-subhead">Courses</h2>
          <ul className="app-rows">
            {bought.map((course) => (
              <li key={course.id}>
                <AppIcon name="learning" size={26} />
                <div>
                  <h3>
                    <Link href={`/dashboard/learning/course/${course.slug}`}>{course.title}</Link>
                  </h3>
                  <p>Bought {ukDate(course.bought!.at)}</p>
                </div>
                {course.bought!.invoiceId ? (
                  <a className="app-textlink bought-invoice" href={`/api/invoices/${course.bought!.invoiceId}`} aria-label={`Download the invoice for ${course.title}`}>
                    <AppIcon name="download" size={19} /> Invoice
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
