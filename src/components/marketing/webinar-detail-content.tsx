'use client';

import { useState } from 'react';
import Link from 'next/link';
import { TicketPurchaseModal } from '@/components/dashboard/ticket-purchase-modal';
import type { TicketPurchaseModalData } from '@/components/dashboard/ticket-purchase-modal';
import { Button } from '@astryxdesign/core/Button';
import { LinkButton } from '@/components/marketing/link-button';
import { canBuy, formatLength, formatPrice, isOpen } from '@/components/marketing/webinar-format';
import type { Webinar } from '@/lib/data/webinars';
import { getJoinWebinarUrl } from '@/app/dashboard/webinars/actions';

interface WebinarDetailContentProps {
  webinar: Webinar;
  hasAccess: boolean;
  isLoggedIn: boolean;
}

export function WebinarDetailContent({
  webinar,
  hasAccess,
  isLoggedIn,
}: WebinarDetailContentProps): React.ReactElement {
  const [modalOpen, setModalOpen] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const modalData: TicketPurchaseModalData = {
    title: webinar.title,
    expert: webinar.expert,
    date: webinar.dateLabel,
    duration: webinar.duration,
    price: webinar.price,
    type:
      webinar.status === 'recorded'
        ? 'recorded'
        : webinar.status === 'live'
          ? 'live'
          : 'upcoming',
  };

  const handleJoinWebinar = async () => {
    setJoinError(null);
    setJoinLoading(true);
    try {
      const result = await getJoinWebinarUrl(webinar.slug);
      if ('url' in result) {
        window.location.href = result.url;
        return;
      }
      setJoinError(result.error);
    } finally {
      setJoinLoading(false);
    }
  };

  const handlePurchaseSuccess = () => {
    setModalOpen(false);
    window.location.href = `/dashboard/webinars/${webinar.slug}`;
  };

  const isLiveOrUpcoming = webinar.status === 'live' || webinar.status === 'upcoming';
  const showAuthCTAs = !isLoggedIn;
  const showBuyTicket = isLoggedIn && isLiveOrUpcoming && !hasAccess && canBuy(webinar);
  const showBuyReplay = isLoggedIn && webinar.status === 'recorded' && !hasAccess && canBuy(webinar);
  const showJoinWebinar = isLiveOrUpcoming && hasAccess;
  const showWatchReplay = webinar.status === 'recorded' && hasAccess && webinar.hasReplay;
  const showViewInDashboard = hasAccess;

  const signInUrl = `/sign-in?redirect=${encodeURIComponent(`/webinars/${webinar.slug}`)}`;
  const signUpUrl = `/sign-up?redirect=${encodeURIComponent(`/webinars/${webinar.slug}`)}`;

  const when = webinar.scheduledAt
    ? new Date(webinar.scheduledAt).toLocaleString('en-GB', {
        timeZone: 'Europe/London',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' UK time'
    : 'To be confirmed';

  return (
    <>
      <div className="mu-detail">
        <Link href="/webinars" className="mu-back">
          All webinars
        </Link>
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
          </div>
          <aside className="mu-ticket">
            <p className="mu-ticket-price">{formatPrice(webinar.price)}</p>
            <dl>
              <dt>Status</dt>
              <dd>{webinar.status === 'recorded' ? 'Replay available' : webinar.status === 'live' ? 'Live now' : isOpen(webinar) ? 'Upcoming' : 'This date has passed'}</dd>
              {webinar.status !== 'recorded' ? (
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
            </dl>
            <div className="mu-ticket-actions">
              {showAuthCTAs && canBuy(webinar) ? (
                <>
                  <LinkButton href={`/webinars/${webinar.slug}/ticket`} label={webinar.status === 'recorded' ? 'Buy the replay' : 'Get a ticket'} />
                  <p className="mu-ticket-note">
                    You do not need an account first. Have one? <Link href={signInUrl}>Sign in</Link>
                  </p>
                </>
              ) : showAuthCTAs ? (
                <>
                  <LinkButton href={signInUrl} label="Sign in" />
                  <LinkButton href={signUpUrl} label="Create a free account" variant="secondary" />
                </>
              ) : null}
              {showBuyTicket || showBuyReplay ? (
                <Button
                  size="lg"
                  variant="primary"
                  label={webinar.status === 'recorded' ? 'Buy the replay' : 'Get a ticket'}
                  onClick={() => setModalOpen(true)}
                />
              ) : null}
              {showJoinWebinar ? (
                <Button size="lg" variant="primary" label="Join the webinar" isLoading={joinLoading} onClick={handleJoinWebinar} />
              ) : null}
              {showWatchReplay ? (
                <LinkButton href={`/dashboard/webinars/${webinar.slug}/replay`} label="Watch the replay" />
              ) : null}
              {showViewInDashboard ? (
                <LinkButton href={`/dashboard/webinars/${webinar.slug}`} label="View in dashboard" variant="secondary" />
              ) : null}
              {joinError ? (
                <p role="alert" className="mu-error">
                  {joinError}
                </p>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      <TicketPurchaseModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        data={modalData}
        webinarSlug={webinar.slug}
        onSuccess={handlePurchaseSuccess}
      />
    </>
  );
}
