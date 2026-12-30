import Link from 'next/link';
import { LinkButton } from '@/components/marketing/link-button';
import type { LearnerSnapshot, LearnerWebinar } from '@/lib/data/learner';
import type { ActivityItem } from '@/lib/data/activity';
import { isFinalNext } from '@/lib/utils/final-quiz';
import { roughTime } from '@/lib/utils/duration';
import { studySummary } from '@/lib/utils/study';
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
  /** The latest few things they did. */
  recent: ActivityItem[];
}

const hoursLabel = (minutes: number): string => (minutes === 0 ? '0' : (minutes / 60).toFixed(1).replace(/\.0$/, ''));

/** How far through, as a line that fills. The words next to it say the same. */
const Bar = ({ percent }: { percent: number }): React.ReactElement => (
  <span className="app-bar" aria-hidden="true">
    <i style={{ width: `${percent}%` }} />
  </span>
);

const lessonHref = (step: NonNullable<LearnerSnapshot['next']>): string => `/dashboard/learning/module/${step.module.slug}/lesson/${step.lesson.id}`;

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

export function OverviewContent({ name, data, recent }: OverviewContentProps): React.ReactElement {
  const hour = Number(new Date().toLocaleString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', hour12: false })) % 24;
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const upcoming = data.webinars.filter((webinar) => isOpen(webinar));
  const session: LearnerWebinar | undefined = upcoming.find((webinar) => webinar.purchased) ?? upcoming[0];
  const study = studySummary(data.activity);
  const isNew = data.tally.all === 0;
  const percent = data.lessonsTotal ? data.lessonsDone / data.lessonsTotal : 0;
  const shelf = data.courses
    .filter((course) => course.total > 0 && !course.needsBuying)
    .sort((a, b) => Number(b.done > 0 && b.done < b.total) - Number(a.done > 0 && a.done < a.total) || Number(a.done === a.total) - Number(b.done === b.total))
    .slice(0, 4);

  const { next } = data;
  const final = data.courses.find(isFinalNext);
  const course = next ? data.courses.find((item) => item.modules.includes(next.module)) : undefined;
  const after = next ? next.module.lessons.slice(next.module.lessons.indexOf(next.lesson) + 1).find((lesson) => !lesson.done) : undefined;
  const takes = next?.lesson.duration && next.lesson.duration !== 'TBA' ? next.lesson.duration : null;
  const summary = isNew
    ? data.lessonsTotal
      ? 'Welcome to MedUni. One short lesson is a good place to start.'
      : 'Welcome to MedUni.'
    : study.thisWeek
      ? `You have finished ${study.thisWeek} ${study.thisWeek === 1 ? 'lesson or quiz' : 'lessons and quizzes'} this week${study.run > 1 ? ` and studied ${study.run} days in a row` : ''}.`
      : `Nothing finished yet this week.${takes ? ` Your next lesson takes ${takes}.` : ''}`;

  const practice = [
    ...data.cases
      .filter((item) => !item.passed)
      .map((item) => ({ id: item.id, icon: 'case' as const, title: item.title, href: `/dashboard/learning/case-study/${item.id}`, facts: ['Case study', item.specialty, item.estimatedTime, item.bestScore === null ? null : `best so far ${item.bestScore}%`] })),
    ...data.materials
      .filter((item) => item.type === 'quiz' && !item.passed)
      .map((item) => ({ id: item.id, icon: 'quiz' as const, title: item.title, href: `/dashboard/learning/content/${item.id}`, facts: ['Quiz', item.estimatedTime] })),
  ].slice(0, 3);

  return (
    <div className="app-page">
      <header className="app-head">
        <h1>
          {greeting}
          {name ? `, ${name.trim().split(/\s+/)[0]}` : ''}
        </h1>
        <p>{summary}</p>
      </header>

      <div className="app-lead">
        <section className="app-continue">
          <div>
            {final && (!next || final.lastTouched === data.courses.map((item) => item.lastTouched ?? '').sort().at(-1)) ? (
              <>
                <h2>Take the final quiz</h2>
                <p>You have finished every module of {final.title}. Pass the final quiz to earn your certificate.</p>
                <LinkButton href={`/dashboard/learning/course/${final.slug}/final-quiz`} label="Take the final quiz" />
              </>
            ) : next ? (
              <>
                <h2>
                  {isNew ? 'Start with' : course?.done ? 'Carry on with' : 'Next up,'} {next.lesson.title}
                </h2>
                <p className="lesson-facts">
                  <AppIcon name={next.lesson.isQuiz ? 'quiz' : next.lesson.isVideo ? 'video' : 'learning'} size={20} />
                  {[next.lesson.isQuiz ? 'Quiz' : next.lesson.isVideo ? 'Video' : 'Reading', takes].filter(Boolean).join(', ')}
                </p>
                <LinkButton href={lessonHref(next)} label={next.lesson.isQuiz ? 'Take the quiz' : course?.done ? 'Continue' : 'Start learning'} />
                {course ? (
                  <div className="app-continue-course">
                    <Bar percent={course.percent} />
                    <p>
                      <Link href={`/dashboard/learning/course/${course.slug}`}>{course.title}</Link>, {course.done} of {course.total} lessons finished
                      {after ? <small>After this: {after.title}</small> : null}
                    </p>
                  </div>
                ) : null}
              </>
            ) : data.lessonsTotal > 0 ? (
              <>
                <h2>Every lesson done</h2>
                <p>You have finished all {data.lessonsTotal} lessons. Keep sharp with a case study.</p>
                <LinkButton href="/dashboard/learning?show=cases" label="Open case studies" />
              </>
            ) : data.courses.some((item) => item.total > 0) ? (
              <>
                <h2>Choose your first course</h2>
                <p>See what each one covers and what it costs. Case studies are free to try in the meantime.</p>
                <LinkButton href="/dashboard/learning" label="See the courses" />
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

      {isNew ? null : (
        <dl className="app-numbers">
          <div>
            <dt>
              <Link href="/dashboard/activity?show=lessons">Lessons finished</Link>
            </dt>
            <dd>
              {data.lessonsDone}
              <small> of {data.lessonsTotal}</small>
            </dd>
          </div>
          <div>
            <dt>
              <Link href="/dashboard/activity">Hours studied</Link>
            </dt>
            <dd>{hoursLabel(data.minutes)}</dd>
          </div>
          <div>
            <dt>
              <Link href="/dashboard/activity?show=quizzes">Quiz average</Link>
            </dt>
            <dd>{data.quizAverage === null ? 'None yet' : `${data.quizAverage}%`}</dd>
          </div>
          <div>
            <dt>
              <Link href="/dashboard/certificates">Certificates</Link>
            </dt>
            <dd>{data.certificates}</dd>
          </div>
        </dl>
      )}

      <div className="app-columns">
        <div>
          <section>
            <div className="app-title">
              <h2>Your courses</h2>
              <Link href="/dashboard/learning">See all</Link>
            </div>
            {shelf.length === 0 ? (
              <p className="app-quiet">{data.courses.length ? 'A course appears here once it is yours.' : 'Courses appear here once they are published.'}</p>
            ) : (
              <ul className="app-shelf">
                {shelf.map((item) => {
                  const isDone = item.done === item.total;
                  return (
                    <li key={item.id}>
                      <SliceMeter done={item.done} total={item.total} size={64} />
                      <div>
                        <Link href={`/dashboard/learning/course/${item.slug}`}>{item.title}</Link>
                        <span>
                          {isDone
                            ? isFinalNext(item) ? 'Final quiz to take' : 'Finished'
                            : item.done === 0
                              ? `${item.total} lessons${item.minutes ? `, ${roughTime(item.minutes)}` : ''}`
                              : `${item.done} of ${item.total} lessons${item.minutesLeft ? `, ${roughTime(item.minutesLeft)} left` : ''}`}
                        </span>
                        {item.done && !isDone ? <Bar percent={item.percent} /> : null}
                      </div>
                      {isFinalNext(item) ? (
                        <LinkButton href={`/dashboard/learning/course/${item.slug}/final-quiz`} label="Take it" name={`Take the final quiz for ${item.title}`} variant="secondary" size="md" />
                      ) : item.next && !isDone ? (
                        <LinkButton href={lessonHref(item.next)} label={item.done ? 'Continue' : 'Start'} name={`${item.done ? 'Continue' : 'Start'} ${item.title}`} variant="secondary" size="md" />
                      ) : (
                        <AppIcon name="next" />
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          {practice.length ? (
            <section>
              <div className="app-title">
                <h2>For practice</h2>
                <Link href="/dashboard/learning?show=cases">See case studies</Link>
              </div>
              <ul className="app-log">
                {practice.map((item) => (
                  <li key={item.id}>
                    <AppIcon name={item.icon} />
                    <span>
                      <Link href={item.href}>{item.title}</Link>
                      <small>{item.facts.filter(Boolean).join(', ')}</small>
                    </span>
                    <AppIcon name="next" />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <section>
          <div className="app-title">
            <h2>Your last 12 weeks</h2>
            {isNew ? null : <Link href="/dashboard/activity">See all activity</Link>}
          </div>
          <ActivityGrid study={study} />
          {recent.length > 0 ? <ActivityList items={recent} withDay /> : null}
        </section>
      </div>
    </div>
  );
}
