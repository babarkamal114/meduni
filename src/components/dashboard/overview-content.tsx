import Link from 'next/link';
import { LinkButton } from '@/components/marketing/link-button';
import type { LearnerSnapshot, LearnerWebinar } from '@/lib/data/learner';
import type { RecentActivityItem } from '@/lib/data/dashboard';
import { isOpen } from '@/components/marketing/webinar-format';
import { ActivityGrid } from './activity-grid';
import { ActivityList } from './activity-feed';
import { AppIcon } from './app-icon';
import { Countdown } from './countdown';
import { HeartProgress } from './heart-progress';
import { SliceMeter } from './slice-meter';

interface OverviewContentProps {
  name: string | null;
  data: LearnerSnapshot;
  activities: RecentActivityItem[];
}

const hoursLabel = (minutes: number): string => (minutes === 0 ? '0' : (minutes / 60).toFixed(1).replace(/\.0$/, ''));

export function sessionDate(at: string | null): string {
  if (!at) return 'Date to be confirmed';
  return `${new Date(at).toLocaleString('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })} UK time`;
}

export function OverviewContent({ name, data, activities }: OverviewContentProps): React.ReactElement {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hour12: false }));
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const upcoming = data.webinars.filter((webinar) => isOpen(webinar));
  const session: LearnerWebinar | undefined = upcoming.find((webinar) => webinar.purchased) ?? upcoming[0];
  const isNew = data.activity.length === 0 && !data.webinars.some((webinar) => webinar.purchased);
  const percent = data.lessonsTotal ? data.lessonsDone / data.lessonsTotal : 0;
  const shelf = data.courses
    .filter((course) => course.total > 0)
    .sort((a, b) => Number(b.done > 0 && b.done < b.total) - Number(a.done > 0 && a.done < a.total))
    .slice(0, 4);

  return (
    <div className="app-page">
      <header className="app-head">
        <h1>
          {greeting}
          {name ? `, ${name.trim().split(/\s+/)[0]}` : ''}
        </h1>
      </header>

      <div className="app-lead">
        <section className="app-continue">
          <div>
            {data.next ? (
              <>
                <h2>{data.next.module.done > 0 || !isNew ? 'Carry on with' : 'Start with'} {data.next.lesson.title}</h2>
                <p>
                  {data.next.module.title}. {data.next.module.done} of {data.next.module.total} lessons done
                  {data.next.lesson.duration && data.next.lesson.duration !== 'TBA' ? `, next one takes ${data.next.lesson.duration}` : ''}.
                </p>
                <LinkButton
                  href={`/dashboard/learning/module/${data.next.module.slug}/lesson/${data.next.lesson.id}`}
                  label={data.next.lesson.isQuiz ? 'Take the quiz' : data.next.module.done > 0 ? 'Continue' : 'Start learning'}
                />
              </>
            ) : data.lessonsTotal > 0 ? (
              <>
                <h2>Every lesson done</h2>
                <p>You have finished all {data.lessonsTotal} lessons. Keep sharp with a case study.</p>
                <LinkButton href="/dashboard/learning?show=cases" label="Open case studies" />
              </>
            ) : (
              <>
                <h2>Lessons are on their way</h2>
                <p>No courses have been published yet. You can explore the anatomy models in the meantime.</p>
                <LinkButton href="/anatomy" label="Open the models" />
              </>
            )}
          </div>
          <HeartProgress percent={percent} done={data.lessonsDone} total={data.lessonsTotal} />
        </section>

        <section className="app-session">
          {session ? (
            <>
              <h2>{session.purchased ? 'Your next webinar' : 'Next webinar'}</h2>
              <p className="app-session-title">
                <Link href={`/dashboard/webinars/${session.slug}`}>{session.title}</Link>
              </p>
              <p>{session.expert}</p>
              <p>{sessionDate(session.scheduledAt)}</p>
              <Countdown scheduledAt={session.scheduledAt} duration={session.duration} />
              <div className="mu-actions">
                <LinkButton href={`/dashboard/webinars/${session.slug}`} label={session.purchased ? 'Open session' : 'Get a ticket'} variant="secondary" size="md" />
                {session.purchased && session.scheduledAt ? (
                  <a className="app-textlink" href={`/api/webinars/${session.slug}/calendar`}>
                    <AppIcon name="calendar" size={19} /> Add to calendar
                  </a>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <h2>No live dates yet</h2>
              <p>New sessions are being scheduled. You will get a notification when one is added.</p>
              <LinkButton href="/dashboard/webinars" label="See replays" variant="secondary" size="md" />
            </>
          )}
        </section>
      </div>

      <dl className="app-numbers">
        <div>
          <dt>Lessons done</dt>
          <dd>{data.lessonsDone}</dd>
        </div>
        <div>
          <dt>Hours studied</dt>
          <dd>{hoursLabel(data.minutes)}</dd>
        </div>
        <div>
          <dt>Quiz average</dt>
          <dd>{data.quizAverage === null ? 'None yet' : `${data.quizAverage}%`}</dd>
        </div>
        <div>
          <dt>Certificates</dt>
          <dd>{data.certificates}</dd>
        </div>
      </dl>

      <div className="app-columns">
        <section>
          <div className="app-title">
            <h2>Your courses</h2>
            <Link href="/dashboard/learning">See all</Link>
          </div>
          {shelf.length === 0 ? (
            <p className="app-quiet">Courses appear here once they are published.</p>
          ) : (
            <ul className="app-shelf">
              {shelf.map((course) => (
                <li key={course.id}>
                  <Link href={`/dashboard/learning/course/${course.slug}`}>
                    <SliceMeter done={course.done} total={course.total} size={64} />
                    <span>
                      <strong>{course.title}</strong>
                      {course.done === 0 ? `${course.total} lessons, not started` : course.done === course.total ? 'Finished' : `${course.done} of ${course.total} lessons`}
                    </span>
                    <AppIcon name="next" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <div className="app-title">
            <h2>Your last 12 weeks</h2>
            <Link href="/dashboard/activity">See activity</Link>
          </div>
          <ActivityGrid times={data.activity} />
          {activities.length > 0 ? <ActivityList items={activities} /> : null}
        </section>
      </div>
    </div>
  );
}
