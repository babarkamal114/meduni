import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DeletePerson } from '@/components/admin/delete-person';
import { LockedQuizzes } from '@/components/admin/locked-quizzes';
import { AccessSwitch } from '@/components/admin/access-switch';
import { AppIcon } from '@/components/dashboard/app-icon';
import { PageHead } from '@/components/dashboard/page-head';
import { SliceMeter } from '@/components/dashboard/slice-meter';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getPerson } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';

export const metadata: Metadata = { title: 'Person' };

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const [{ id }, me] = await Promise.all([params, requireAdmin()]);
  const detail = await getPerson(id);
  if (!detail) notFound();
  const { person, certificates, locked, courses, tickets, modules, quizzes } = detail;
  const name = person.full_name?.trim() || person.email;
  const isAdmin = person.role === 'admin';
  const account: [string, React.ReactNode][] = [
    ['Email', <a key="mail" href={`mailto:${person.email}`}>{person.email}</a>],
    ['Email verified', person.email_verified_at ? ukDate(person.email_verified_at) : 'Not yet'],
    ['Joined', ukDate(person.created_at)],
    ['Access', isAdmin ? 'Admin' : 'Learner'],
  ];
  return (
    <div className="app-page">
      <PageHead title={name} back={{ href: '/admin/people', label: 'People' }} />
      <div className="adm-editor">
        <div className="adm-person">
          {locked.length ? <LockedQuizzes personId={id} quizzes={locked} /> : null}
          {certificates.length ? (
            <section>
              <h2>Certificates</h2>
              <ul className="adm-rows">
                {certificates.map((item) => (
                  <li key={item.id}>
                    <AppIcon name="certificates" />
                    <div>
                      <h3>{item.title}</h3>
                      <p>Earned {ukDate(item.at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section>
            <h2>Learning</h2>
            {modules.length ? (
              <ul className="adm-rows">
                {modules.map((item) => (
                  <li key={item.id}>
                    <SliceMeter done={item.done} total={item.total} size={52} />
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.certifiedAt ? `Module certificate earned ${ukDate(item.certifiedAt)}` : `${item.done} of ${item.total} lessons`}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="app-quiet">No lessons finished yet.</p>
            )}
          </section>
          <section>
            <h2>Tickets</h2>
            {tickets.length ? (
              <ul className="adm-rows">
                {tickets.map((ticket) => (
                  <li key={ticket.registrationId}>
                    <AppIcon name="tickets" />
                    <div>
                      <h3>
                        <Link href={`/admin/webinars/${ticket.webinarId}/attendees`}>{ticket.title}</Link>
                      </h3>
                      <p>
                        Booked {ukDate(ticket.bookedAt)}, {ticket.paid ? 'paid by card' : 'no payment recorded'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="app-quiet">No tickets.</p>
            )}
          </section>
          {courses.length ? (
            <section>
              <h2>Courses bought or given</h2>
              <ul className="adm-rows">
                {courses.map((course) => (
                  <li key={course.id}>
                    <AppIcon name="learning" />
                    <div>
                      <h3>
                        <Link href={`/admin/courses/${course.id}/learners`}>{course.title}</Link>
                      </h3>
                      <p>{course.paid ? `Bought ${ukDate(course.at)}` : `Given ${ukDate(course.at)}, no payment`}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <section>
            <h2>Quiz attempts</h2>
            {quizzes.length ? (
              <div className="adm-table">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Quiz</th>
                      <th scope="col">Date</th>
                      <th scope="col" className="is-number">
                        Score
                      </th>
                      <th scope="col">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizzes.slice(0, 50).map((quiz, index) => (
                      <tr key={index}>
                        <th scope="row">{quiz.title}</th>
                        <td>{ukDate(quiz.at)}</td>
                        <td className="is-number">{quiz.score}%</td>
                        <td>{quiz.passed ? 'Passed' : 'Not passed'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="app-quiet">No quizzes taken.</p>
            )}
          </section>
        </div>
        <aside>
          <section className="adm-publish">
            <h2>Account</h2>
            <dl className="adm-facts">
              {account.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <AccessSwitch personId={id} name={name} isAdmin={isAdmin} isMe={id === me.id} />
            {id === me.id || isAdmin ? null : <DeletePerson id={id} name={name} tickets={tickets.length} certificates={certificates.length + modules.filter((item) => item.certifiedAt).length} />}
          </section>
        </aside>
      </div>
    </div>
  );
}
