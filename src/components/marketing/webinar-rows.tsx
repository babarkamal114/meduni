import Link from 'next/link';
import type { Webinar } from '@/lib/data/webinars';
import { formatLength, formatPrice, isKnown } from './webinar-format';

function DateBlock({ webinar }: { webinar: Webinar }): React.ReactElement {
  if (webinar.status === 'recorded') return <p className="mu-row-date">Replay</p>;
  if (!webinar.scheduledAt) return <p className="mu-row-date">Date to be confirmed</p>;
  const date = new Date(webinar.scheduledAt);
  const format = (options: Intl.DateTimeFormatOptions): string =>
    date.toLocaleString('en-GB', { timeZone: 'Europe/London', ...options });
  return (
    <p className="mu-row-date">
      <time dateTime={webinar.scheduledAt}>
        <strong>{format({ day: 'numeric', month: 'short' })}</strong>
        <span>{format({ weekday: 'long', hour: '2-digit', minute: '2-digit' })} UK time</span>
      </time>
      {webinar.status === 'live' ? <em>Live now</em> : null}
    </p>
  );
}

export function WebinarRows({ webinars }: { webinars: Webinar[] }): React.ReactElement {
  return (
    <ul className="mu-rows">
      {webinars.map((webinar) => (
        <li key={webinar.id}>
          <DateBlock webinar={webinar} />
          <div className="mu-row-main">
            <h3>
              <Link href={`/webinars/${webinar.slug}`}>{webinar.title}</Link>
            </h3>
            {webinar.expert ? <p>{webinar.expert}</p> : null}
            {webinar.outcomes?.length ? <p className="mu-row-topics">{webinar.outcomes.slice(0, 4).join(', ')}</p> : null}
          </div>
          <p className="mu-row-price">
            <strong>{isKnown(webinar.price) ? formatPrice(webinar.price) : 'Price to follow'}</strong>
            {isKnown(webinar.duration) ? <span>{formatLength(webinar.duration)}</span> : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
