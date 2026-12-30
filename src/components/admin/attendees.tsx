'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { giveCourse, removeFromCourse } from '@/app/admin/learning/actions';
import type { ProductKind } from '@/lib/orders/paths';
import { giveTicket, removeTicket } from '@/app/admin/webinars/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { Attendee } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';
import { ConfirmDelete } from './confirm-delete';

const WORDS = {
  webinar: { give: 'Give someone a free ticket', button: 'Give ticket', given: 'Ticket given to', empty: 'Nobody has a ticket yet.', number: 'Ticket', date: 'Booked', search: 'Name, email or ticket', thing: 'ticket', loses: 'They lose the live session and the replay.' },
  course: { give: 'Give someone this course for free', button: 'Give course', given: 'Course given to', empty: 'Nobody has bought this course yet.', number: 'Order', date: 'Date', search: 'Name, email or order', thing: 'place on this course', loses: 'The course closes for them. They keep their progress and certificates.' },
};

/** The people with a ticket for a webinar, or with a paid course. */
export function Attendees({ kind = 'webinar', id, attendees }: { kind?: ProductKind; id: string; attendees: Attendee[] }): React.ReactElement {
  const words = WORDS[kind];
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [giving, give] = useTransition();
  const [removing, setRemoving] = useState<Attendee | null>(null);
  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return attendees.filter((person) => !needle || `${person.name} ${person.email} ${person.orderId}`.toLowerCase().includes(needle));
  }, [attendees, query]);

  return (
    <>
      <form
        className="adm-give"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          setError(null);
          give(async () => {
            const result = await (kind === 'course' ? giveCourse : giveTicket)(id, email).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
            if (!result.success) return setError(result.error);
            toast({ body: `${words.given} ${email.trim()}. We are emailing it to them.` });
            setEmail('');
            router.refresh();
          });
        }}
      >
        <TextInput label={words.give} type="email" placeholder="Their account email" width="320px" value={email} onChange={setEmail} status={error ? { type: 'error', message: error } : undefined} />
        <Button type="submit" label={words.button} variant="secondary" size="md" isLoading={giving} isDisabled={!email.trim()} />
      </form>

      {attendees.length === 0 ? (
        <p className="app-quiet">{words.empty}</p>
      ) : (
        <>
          <div className="app-filters">
            <TextInput label="Search attendees" isLabelHidden type="search" placeholder={words.search} value={query} onChange={setQuery} hasClear width="280px" />
            <a className="app-textlink" href={kind === 'course' ? `/api/admin/courses/${id}/learners` : `/api/admin/webinars/${id}/attendees`} download>
              <AppIcon name="download" size={19} /> Download as a spreadsheet
            </a>
          </div>
          <div className="adm-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">{words.number}</th>
                  <th scope="col">{words.date}</th>
                  <th scope="col">Payment</th>
                  <th scope="col">
                    <span className="mu-visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((person) => (
                  <tr key={person.registrationId}>
                    <th scope="row">
                      <Link href={`/admin/people/${person.userId}`}>{person.name}</Link>
                    </th>
                    <td>{person.email ? <a href={`mailto:${person.email}`}>{person.email}</a> : null}</td>
                    <td>{person.orderId}</td>
                    <td>{ukDate(person.bookedAt)}</td>
                    <td>
                      {person.paymentId ? (
                        <a href={`https://dashboard.stripe.com/payments/${encodeURIComponent(person.paymentId)}`} target="_blank" rel="noopener noreferrer">
                          Paid, see in Stripe
                        </a>
                      ) : (
                        'No payment recorded'
                      )}
                    </td>
                    <td>
                      <button type="button" className="adm-more" aria-label={`Remove ${person.name}’s ${words.thing}`} onClick={() => setRemoving(person)}>
                        <AppIcon name="bin" size={20} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shown.length === 0 ? <p className="app-quiet">Nobody here matches “{query}”.</p> : null}
        </>
      )}
      <ConfirmDelete
        isOpen={removing !== null}
        onClose={() => setRemoving(null)}
        title={`${removing?.name ?? ''}’s ${words.thing}`}
        action="Remove"
        consequence={`${words.loses} ${removing?.paymentId ? 'This does not refund them, so do that in Stripe first.' : ''}`}
        onConfirm={async () => {
          const result = await (kind === 'course' ? removeFromCourse : removeTicket)(removing!.registrationId);
          if (!result.success) return result.error;
          toast({ body: kind === 'course' ? 'Removed from the course' : 'Ticket removed' });
          router.refresh();
          return null;
        }}
      />
    </>
  );
}
