'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { getJoinWebinarUrl } from '@/app/dashboard/webinars/actions';
import { LinkButton } from '@/components/marketing/link-button';
import { formatLength, formatPrice, isOpen } from '@/components/marketing/webinar-format';
import type { LearnerWebinar } from '@/lib/data/learner';
import { AppIcon } from './app-icon';
import { useSessionClock } from './countdown';
import { TicketPurchaseModal } from './ticket-purchase-modal';

export function WebinarDetailContent({ webinar, when }: { webinar: LearnerWebinar; when: string }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const clock = useSessionClock(webinar.scheduledAt, webinar.duration);
  const [buying, setBuying] = useState(false);
  const [joining, setJoining] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const recorded = webinar.status === 'recorded';
  const owned = webinar.purchased;
  const open = isOpen(webinar);

  const join = async (): Promise<void> => {
    setProblem(null);
    setJoining(true);
    try {
      const result = await getJoinWebinarUrl(webinar.slug);
      if ('url' in result) {
        window.location.href = result.url;
        return;
      }
      setProblem(result.error);
    } catch {
      setProblem('The session could not be opened. Check your connection and try again.');
    }
    setJoining(false);
  };

  return (
    <div className="mu-detail-grid">
      <div>
        <h1>{webinar.title}</h1>
        {webinar.expert ? <p className="mu-lead">{webinar.expert}</p> : null}
        {webinar.outcomes?.length ? (
          <>
            <h2>What you will cover</h2>
            <ul className="mu-list">
              {webinar.outcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </>
        ) : null}
        {owned && open ? (
          <>
            <h2>Before you join</h2>
            <ul className="mu-list">
              <li>The join button switches on 15 minutes before the start.</li>
              <li>The session opens in Zoom, so install or update it beforehand.</li>
              <li>If you miss it, your ticket includes the replay once it is ready.</li>
            </ul>
          </>
        ) : null}
      </div>

      <aside className="mu-ticket">
        <p className="mu-ticket-price">{owned ? 'You have a ticket' : formatPrice(webinar.price)}</p>
        {!recorded && open ? <p className="app-countdown">{clock?.label ?? '\u00a0'}</p> : null}
        <dl>
          {!recorded ? (
            <>
              <dt>Date</dt>
              <dd>{when}</dd>
            </>
          ) : null}
          <dt>Length</dt>
          <dd>{formatLength(webinar.duration)}</dd>
          {webinar.discipline ? (
            <>
              <dt>Subject</dt>
              <dd>{webinar.discipline}</dd>
            </>
          ) : null}
          {webinar.orderId ? (
            <>
              <dt>Ticket number</dt>
              <dd>{webinar.orderId}</dd>
            </>
          ) : null}
        </dl>
        <div className="mu-ticket-actions">
          {!owned && (recorded || open) ? (
            <Button label={recorded ? 'Buy the replay' : 'Get a ticket'} variant="primary" size="lg" onClick={() => setBuying(true)} />
          ) : null}
          {owned && open ? (
            <Button
              label={clock && !clock.open ? 'Join (opens 15 minutes before)' : 'Join the session'}
              variant="primary"
              size="lg"
              isLoading={joining}
              isDisabled={!clock?.open}
              onClick={() => void join()}
            />
          ) : null}
          {owned && open && webinar.scheduledAt ? (
            <a className="app-textlink" href={`/api/webinars/${webinar.slug}/calendar`}>
              <AppIcon name="calendar" size={19} /> Add to calendar
            </a>
          ) : null}
          {owned && recorded && webinar.hasReplay ? <LinkButton href={`/dashboard/webinars/${webinar.slug}/replay`} label="Watch the replay" /> : null}
          {(owned && recorded && !webinar.hasReplay) || (!recorded && !open) ? (
            <p>This session has finished. {owned ? 'The replay will appear here when it is ready.' : 'The replay will go on sale when it is ready.'}</p>
          ) : null}
          {problem ? (
            <p role="alert" className="mu-error">
              {problem}
            </p>
          ) : null}
        </div>
      </aside>

      <TicketPurchaseModal
        open={buying}
        onOpenChange={setBuying}
        data={{
          title: webinar.title,
          expert: webinar.expert,
          date: when,
          duration: webinar.duration,
          price: webinar.price,
          type: webinar.status,
        }}
        webinarSlug={webinar.slug}
        onSuccess={() => {
          setBuying(false);
          toast({ body: 'Ticket confirmed' });
          router.refresh();
        }}
      />
    </div>
  );
}
