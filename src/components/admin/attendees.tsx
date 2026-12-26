'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { giveTicket, removeTicket } from '@/app/admin/webinars/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { Attendee } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';
import { ConfirmDelete } from './confirm-delete';

export function Attendees({ webinarId, attendees }: { webinarId: string; attendees: Attendee[] }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [giving, give] = useTransition();
  const [removing, setRemoving] = useState<Attendee | null>(null);
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return attendees.filter((person) => !words || `${person.name} ${person.email} ${person.orderId}`.toLowerCase().includes(words));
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
            const result = await giveTicket(webinarId, email).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
            if (!result.success) return setError(result.error);
            toast({ body: `Ticket given to ${email.trim()}` });
            setEmail('');
            router.refresh();
          });
        }}
      >
        <TextInput label="Give someone a free ticket" type="email" placeholder="Their account email" width="320px" value={email} onChange={setEmail} status={error ? { type: 'error', message: error } : undefined} />
        <Button type="submit" label="Give ticket" variant="secondary" size="md" isLoading={giving} isDisabled={!email.trim()} />
      </form>

      {attendees.length === 0 ? (
        <p className="app-quiet">Nobody has a ticket yet.</p>
      ) : (
        <>
          <div className="app-filters">
            <TextInput label="Search attendees" isLabelHidden type="search" placeholder="Name, email or ticket" value={query} onChange={setQuery} hasClear width="280px" />
            <a className="app-textlink" href={`/api/admin/webinars/${webinarId}/attendees`} download>
              <AppIcon name="download" size={19} /> Download as a spreadsheet
            </a>
          </div>
          <div className="adm-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Ticket</th>
                  <th scope="col">Booked</th>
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
                      <button type="button" className="adm-more" aria-label={`Remove ${person.name}’s ticket`} onClick={() => setRemoving(person)}>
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
        title={`${removing?.name ?? ''}’s ticket`}
        action="Remove"
        consequence={`They lose the live session and the replay. ${removing?.paymentId ? 'This does not refund them, so do that in Stripe first.' : ''}`}
        onConfirm={async () => {
          const result = await removeTicket(removing!.registrationId);
          if (!result.success) return result.error;
          toast({ body: 'Ticket removed' });
          router.refresh();
          return null;
        }}
      />
    </>
  );
}
