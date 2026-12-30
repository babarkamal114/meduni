import Link from 'next/link';
import type { Webinar } from '@/lib/data/webinars';
import { Countdown } from '@/components/dashboard/countdown';
import { LinkButton } from './link-button';
import { formatLength, formatPrice, isKnown } from './webinar-format';
import { WebinarRows } from './webinar-rows';

const part = (at: string, options: Intl.DateTimeFormatOptions): string => new Date(at).toLocaleString('en-GB', { timeZone: 'Europe/London', ...options });

/** The next session in full, with the ones after it as a list. */
export function NextWebinars({ webinars }: { webinars: Webinar[] }): React.ReactElement {
  const [next, ...later] = webinars;
  const href = `/webinars/${next.slug}`;
  const isReplay = next.status === 'recorded';
  const facts = [isKnown(next.price) && formatPrice(next.price), isKnown(next.duration) && formatLength(next.duration)].filter(Boolean);

  return (
    <div className={`mu-next ${later.length ? '' : 'is-only'}`}>
      <article>
        <header>
          {isReplay || !next.scheduledAt ? (
            <p className="mu-next-day">{isReplay ? 'Replay' : 'Date to be confirmed'}</p>
          ) : (
            <time dateTime={next.scheduledAt}>
              <strong>{part(next.scheduledAt, { day: 'numeric' })}</strong>
              <span>
                {part(next.scheduledAt, { month: 'long' })}
                <br />
                {part(next.scheduledAt, { weekday: 'long', hour: '2-digit', minute: '2-digit' })} UK time
              </span>
            </time>
          )}
          {next.status === 'live' ? <em>Live now</em> : next.scheduledAt && !isReplay ? <Countdown scheduledAt={next.scheduledAt} duration={next.duration} /> : null}
        </header>
        <div>
          <h3>
            <Link href={href}>{next.title}</Link>
          </h3>
          {next.expert ? <p>With {next.expert}</p> : null}
          {next.outcomes?.length ? (
            <ul>
              {next.outcomes.slice(0, 4).map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <footer>
          <LinkButton href={href} label={isReplay ? 'Watch the replay' : 'See details and book'} variant="secondary" />
          {facts.length ? <p>{facts.join(', ')}</p> : null}
        </footer>
      </article>
      {later.length ? (
        <div>
          <h3>{isReplay ? 'More replays' : 'After that'}</h3>
          <WebinarRows webinars={later} />
        </div>
      ) : null}
    </div>
  );
}
