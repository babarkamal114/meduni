import Link from 'next/link';
import { WeekBars } from '@/components/admin/week-bars';
import { AppIcon } from '@/components/dashboard/app-icon';
import { Countdown } from '@/components/dashboard/countdown';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { listServices } from '@/lib/admin/services';
import { countSpam, getOverview, listCases, listCourses, listMaterials, listModules, listWebinars } from '@/lib/data/admin';
import { ukDate, ukDateTime } from '@/lib/utils/uk-time';

const number = (value: number): string => value.toLocaleString('en-GB');

export default async function AdminPage(): Promise<React.ReactElement> {
  const [overview, webinars, modules, cases, materials, spam, { courses, loose }] = await Promise.all([getOverview(), listWebinars(), listModules(), listCases(), listMaterials(), countSpam(), listCourses()]);

  const unfinished = (items: { id: string; title: string; isDraft: boolean; issues: string[] }[], base: string): { text: string; detail: string; href: string }[] =>
    items.filter((item) => !item.isDraft).flatMap((item) => item.issues.map((issue) => ({ text: item.title, detail: issue, href: `${base}/${item.id}/edit` })));
  const jobs = [
    ...(spam
      ? [{ text: spam === 1 ? 'One account looks like spam' : `${number(spam)} accounts look like spam`, detail: 'Check them, then delete them together.', href: '/admin/people?role=spam' }]
      : []),
    ...listServices()
      .filter((service) => !service.ready)
      .map((service) => ({ text: `${service.name} is not set up`, detail: service.without, href: '/admin/settings' })),
    ...unfinished(webinars, '/admin/webinars'),
    ...(courses === null ? [{ text: 'Courses are not switched on yet', detail: 'One database step is left.', href: '/admin/courses' }] : []),
    ...(courses && loose.length ? [{ text: loose.length === 1 ? 'One module is not in a course' : `${loose.length} modules are not in a course`, detail: 'Learners only see modules that are in one.', href: '/admin/courses' }] : []),
    ...(courses ?? []).filter((item) => !item.isDraft).flatMap((item) => item.issues.map((issue) => ({ text: item.title, detail: issue, href: `/admin/courses/${item.id}` }))),
    ...unfinished(modules, '/admin/learning/modules'),
    ...unfinished(cases, '/admin/learning/case-studies'),
    ...unfinished(materials, '/admin/content'),
  ];
  const drafts = [...(courses ?? []), ...webinars, ...modules, ...cases, ...materials].filter((item) => item.isDraft).length;
  const next = webinars.filter((item) => item.stage === 'upcoming' && item.scheduledAt).sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!))[0];

  return (
    <div className="app-page">
      <PageHead title="Overview" />
      <div className="adm-lead">
        <section className="adm-jobs">
          <h2>{jobs.length ? `${jobs.length} ${jobs.length === 1 ? 'thing needs' : 'things need'} you` : 'Nothing needs you'}</h2>
          {jobs.length ? (
            <ul>
              {jobs.slice(0, 7).map((job, index) => (
                <li key={index}>
                  <Link href={job.href} className="adm-job">
                    <AppIcon name="warning" size={20} />
                    <span>
                      <strong>{job.text}</strong>
                      {job.detail}
                    </span>
                    <AppIcon name="next" size={18} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Every live webinar, lesson and file is complete.</p>
          )}
          {jobs.length > 7 ? <p>And {jobs.length - 7} more, marked in each list.</p> : null}
          {drafts ? <p>{drafts === 1 ? 'One item is' : `${drafts} items are`} still in drafts.</p> : null}
        </section>
        <section className="app-session">
          <h2>Next webinar</h2>
          {next ? (
            <>
              <p className="app-session-title">{next.title}</p>
              <p>{next.expert}</p>
              <p>{ukDateTime(next.scheduledAt!)}</p>
              <Countdown scheduledAt={next.scheduledAt!} duration={next.duration} />
              <div className="mu-actions">
                <LinkButton href={`/admin/webinars/${next.id}/attendees`} label={`${number(next.tickets)} ${next.tickets === 1 ? 'ticket' : 'tickets'}`} size="md" />
                <Link className="app-textlink" href={`/admin/webinars/${next.id}/edit`}>
                  Edit
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="app-session-title">Nothing is scheduled</p>
              <p>Learners see an empty list until you publish one.</p>
              <LinkButton href="/admin/webinars/new" label="Add webinar" size="md" />
            </>
          )}
        </section>
      </div>
      <dl className="app-numbers">
        <div>
          <dt>People, {number(overview.newPeople)} new in 30 days</dt>
          <dd>{number(overview.people)}</dd>
        </div>
        <div>
          <dt>Tickets, {number(overview.newTickets)} new in 30 days</dt>
          <dd>{number(overview.tickets)}</dd>
        </div>
        <div>
          <dt>Lessons finished</dt>
          <dd>{number(overview.lessonsFinished)}</dd>
        </div>
        <div>
          <dt>Certificates earned</dt>
          <dd>{number(overview.certificates)}</dd>
        </div>
      </dl>
      <div className="app-columns">
        <section>
          <div className="app-title">
            <h2>The last 12 weeks</h2>
          </div>
          <div className="adm-charts">
            <WeekBars title="new people" unit={['person', 'people']} weeks={overview.weeks.map((week) => ({ label: week.label, value: week.people }))} />
            <WeekBars title="tickets" unit={['ticket', 'tickets']} weeks={overview.weeks.map((week) => ({ label: week.label, value: week.tickets }))} />
          </div>
        </section>
        <section>
          <div className="app-title">
            <h2>Latest</h2>
            <Link href="/admin/people">See people</Link>
          </div>
          {overview.recent.length ? (
            <ul className="app-log adm-log">
              {overview.recent.map((item) => (
                <li key={item.id}>
                  <p>
                    <Link href={item.href}>{item.name}</Link> {item.text}
                    <small>{ukDate(item.at)}</small>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="app-quiet">New sign-ups and tickets will appear here.</p>
          )}
        </section>
      </div>
    </div>
  );
}
