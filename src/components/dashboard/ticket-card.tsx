import { LinkButton } from '@/components/marketing/link-button';
import { formatLength, isOpen } from '@/components/marketing/webinar-format';
import type { LearnerWebinar } from '@/lib/data/learner';
import { AppIcon } from './app-icon';
import { Countdown } from './countdown';
import { sessionDate } from './overview-content';

export function TicketCard({ webinar }: { webinar: LearnerWebinar }): React.ReactElement {
  const open = isOpen(webinar);
  const recorded = webinar.status === 'recorded';
  const href = `/dashboard/webinars/${webinar.slug}`;
  return (
    <li className={`app-ticket ${open ? 'is-live' : ''}`}>
      <div>
        <h3>{webinar.title}</h3>
        <p>{webinar.expert}</p>
        <p>{recorded ? 'Replay ready to watch' : sessionDate(webinar.scheduledAt)}</p>
        <p className="app-meta">
          {open ? <Countdown scheduledAt={webinar.scheduledAt} duration={webinar.duration} /> : recorded ? formatLength(webinar.duration) : 'Finished. The replay is on its way.'}
        </p>
      </div>
      <div>
        <p>
          Ticket
          <strong>{webinar.orderId}</strong>
        </p>
        <LinkButton
          href={recorded && webinar.hasReplay ? `${href}/replay` : href}
          label={recorded && webinar.hasReplay ? 'Watch replay' : open ? 'Open session' : 'View'}
          size="md"
          variant={open ? 'primary' : 'secondary'}
        />
        {open && webinar.scheduledAt ? (
          <a className="app-textlink" href={`/api/webinars/${webinar.slug}/calendar`}>
            <AppIcon name="calendar" size={18} /> Calendar
          </a>
        ) : null}
        {webinar.invoiceId ? (
          <a className="app-textlink" href={`/api/invoices/${webinar.invoiceId}`} download>
            <AppIcon name="download" size={18} /> Invoice
          </a>
        ) : null}
      </div>
    </li>
  );
}
