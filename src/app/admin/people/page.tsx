import type { Metadata } from 'next';
import Link from 'next/link';
import { SuspectList } from '@/components/admin/suspect-list';
import { AppIcon } from '@/components/dashboard/app-icon';
import { PageHead } from '@/components/dashboard/page-head';
import { countSpam, listPeople, listSuspects, PEOPLE_PER_PAGE } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';

export const metadata: Metadata = { title: 'People' };

const FILTERS = [
  { role: '', label: 'Everyone' },
  { role: 'admin', label: 'Admins' },
  { role: 'unverified', label: 'Email not verified' },
  { role: 'spam', label: 'Looks like spam' },
];

export default async function PeoplePage({ searchParams }: { searchParams: Promise<{ q?: string; role?: string; page?: string }> }): Promise<React.ReactElement> {
  const { q = '', role = '', page: rawPage } = await searchParams;
  const page = Math.max(1, Number.parseInt(rawPage ?? '1', 10) || 1);
  const isSpam = role === 'spam';
  const [spam, suspects, { people, total }] = await Promise.all([
    countSpam(),
    isSpam ? listSuspects(page) : [],
    isSpam ? { people: [], total: 0 } : listPeople({ query: q, role, page }),
  ]);
  const pages = Math.max(1, Math.ceil((isSpam ? (spam ?? 0) : total) / PEOPLE_PER_PAGE));
  const href = (nextRole: string, nextPage = 1): string => {
    const next = new URLSearchParams();
    if (q) next.set('q', q);
    if (nextRole) next.set('role', nextRole);
    if (nextPage > 1) next.set('page', String(nextPage));
    return `/admin/people${next.size ? `?${next}` : ''}`;
  };
  return (
    <div className="app-page">
      <PageHead title="People" text={isSpam ? 'Accounts with an advert or a link where the name should be' : `${total.toLocaleString('en-GB')} ${total === 1 ? 'account' : 'accounts'}${q ? ` matching “${q}”` : ''}`} />
      <div className="app-filters">
        <nav className="adm-links" aria-label="Filter people">
          {FILTERS.map((filter) => (
            <Link key={filter.label} href={href(filter.role)} aria-current={filter.role === role ? 'page' : undefined}>
              {filter.label}
              {filter.role === 'spam' && spam ? ` (${spam.toLocaleString('en-GB')})` : ''}
            </Link>
          ))}
        </nav>
        <form className="adm-search" role="search">
          {role && !isSpam ? <input type="hidden" name="role" value={role} /> : null}
          <input type="search" name="q" defaultValue={q} placeholder="Name or email" aria-label="Search people" />
          <button type="submit" aria-label="Search">
            <AppIcon name="search" size={19} />
          </button>
        </form>
      </div>
      {isSpam ? (
        <SuspectList key={suspects.map((person) => person.id).join()} people={suspects} total={spam ?? suspects.length} />
      ) : people.length ? (
        <div className="adm-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Email</th>
                <th scope="col">Joined</th>
                <th scope="col" className="is-number">
                  Tickets
                </th>
                <th scope="col" className="is-number">
                  Lessons
                </th>
                <th scope="col" className="is-number">
                  Certificates
                </th>
              </tr>
            </thead>
            <tbody>
              {people.map((person) => (
                <tr key={person.id}>
                  <th scope="row">
                    <Link href={`/admin/people/${person.id}`}>{person.full_name?.trim() || 'No name given'}</Link>
                    {person.role === 'admin' ? <span className="adm-draft">Admin</span> : null}
                  </th>
                  <td>
                    {person.email}
                    {person.email_verified_at ? null : <small>Not verified</small>}
                  </td>
                  <td>{ukDate(person.created_at)}</td>
                  <td className="is-number">{person.tickets}</td>
                  <td className="is-number">{person.lessons}</td>
                  <td className="is-number">{person.certificates}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="app-quiet">Nobody matches that.</p>
      )}
      {pages > 1 ? (
        <nav className="adm-pages" aria-label="Pages">
          {page > 1 ? <Link href={href(role, page - 1)}>Previous</Link> : null}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href(role, page + 1)}>Next</Link> : null}
        </nav>
      ) : null}
    </div>
  );
}
