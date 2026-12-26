'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { useToast } from '@astryxdesign/core/Toast';
import { LinkButton } from '@/components/marketing/link-button';
import { formatLength, formatPrice, isOpen } from '@/components/marketing/webinar-format';
import type { LearnerWebinar } from '@/lib/data/learner';
import { Countdown } from './countdown';
import { TicketPurchaseModal } from './ticket-purchase-modal';

type Tab = 'upcoming' | 'replays' | 'mine';

const EMPTY: Record<Tab, string> = {
  upcoming: 'No live dates right now. You will get a notification when a session is added.',
  replays: 'No replays yet. Each webinar appears here after it has been recorded.',
  mine: 'You have no webinars yet. Pick one from Upcoming or Replays.',
};

const sessionDay = (at: string): { day: string; month: string; rest: string } => {
  const format = (options: Intl.DateTimeFormatOptions): string => new Date(at).toLocaleString('en-GB', { timeZone: 'Europe/London', ...options });
  return { day: format({ day: 'numeric' }), month: format({ month: 'short' }), rest: `${format({ weekday: 'short' })} ${format({ hour: '2-digit', minute: '2-digit' })}` };
};

export function WebinarsContent({ webinars }: { webinars: LearnerWebinar[] }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const groups = useMemo(
    () => ({
      upcoming: webinars.filter((webinar) => isOpen(webinar)),
      replays: webinars.filter((webinar) => webinar.status === 'recorded'),
      mine: webinars.filter((webinar) => webinar.purchased),
    }),
    [webinars]
  );
  const [tab, setTab] = useState<Tab>(groups.upcoming.length || !groups.replays.length ? 'upcoming' : 'replays');
  const [buying, setBuying] = useState<LearnerWebinar | null>(null);

  return (
    <>
      <div className="app-filters">
        <SegmentedControl label="Show" value={tab} onChange={(value) => setTab(value as Tab)}>
          <SegmentedControlItem value="upcoming" label="Upcoming" />
          <SegmentedControlItem value="replays" label="Replays" />
          <SegmentedControlItem value="mine" label={`Mine${groups.mine.length ? ` (${groups.mine.length})` : ''}`} />
        </SegmentedControl>
      </div>

      {groups[tab].length === 0 ? <p className="app-quiet">{EMPTY[tab]}</p> : null}

      <ul className="app-sessions">
        {groups[tab].map((webinar) => {
          const recorded = webinar.status === 'recorded';
          const when = webinar.scheduledAt && !recorded ? sessionDay(webinar.scheduledAt) : null;
          const href = `/dashboard/webinars/${webinar.slug}`;
          return (
            <li key={webinar.id}>
              <p className="app-day">
                {when ? (
                  <>
                    <strong>{when.day}</strong>
                    <span>{when.month}</span>
                    <small>{when.rest}</small>
                  </>
                ) : (
                  <span>{recorded ? 'Replay' : 'Date soon'}</span>
                )}
              </p>
              <div>
                <h2>
                  <Link href={href}>{webinar.title}</Link>
                </h2>
                <p>{webinar.expert}</p>
                <p className="app-meta">
                  {[webinar.discipline, formatLength(webinar.duration)].filter(Boolean).join(', ')}
                  {!recorded && isOpen(webinar) && webinar.scheduledAt ? (
                    <>
                      . <Countdown scheduledAt={webinar.scheduledAt} duration={webinar.duration} />
                    </>
                  ) : null}
                </p>
              </div>
              <div className="app-session-buy">
                {webinar.purchased ? (
                  <LinkButton
                    href={recorded && webinar.hasReplay ? `${href}/replay` : href}
                    label={recorded ? (webinar.hasReplay ? 'Watch replay' : 'View') : 'Open session'}
                    size="md"
                  />
                ) : recorded || isOpen(webinar) ? (
                  <>
                    <strong>{formatPrice(webinar.price)}</strong>
                    <Button label={recorded ? 'Buy replay' : 'Get ticket'} variant="secondary" size="md" onClick={() => setBuying(webinar)} />
                  </>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      <TicketPurchaseModal
        open={buying !== null}
        onOpenChange={(open) => !open && setBuying(null)}
        data={
          buying && {
            title: buying.title,
            expert: buying.expert,
            date: buying.dateLabel,
            duration: buying.duration,
            price: buying.price,
            type: buying.status,
          }
        }
        webinarSlug={buying?.slug}
        onSuccess={() => {
          setBuying(null);
          setTab('mine');
          toast({ body: 'Ticket confirmed. It is saved under Mine.' });
          router.refresh();
        }}
      />
    </>
  );
}
