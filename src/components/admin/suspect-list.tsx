'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { deletePeople } from '@/app/admin/people/actions';
import type { Suspect } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';
import { ClearSpam } from './clear-spam';
import { ConfirmDelete } from './confirm-delete';

/** Likely spam accounts, ticked and ready to delete. Anyone with a ticket starts unticked and is skipped. */
export function SuspectList({ people, total }: { people: Suspect[]; total: number }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const free = people.filter((person) => !person.tickets).map((person) => person.id);
  const [picked, setPicked] = useState<string[]>(free);
  const [isDeleting, setIsDeleting] = useState(false);
  const count = picked.length;
  const accounts = `${count} ${count === 1 ? 'account' : 'accounts'}`;

  if (!people.length) return <p className="app-quiet">No accounts look like spam.</p>;
  return (
    <>
      {total > people.length ? <ClearSpam total={total} /> : null}
      <div className="app-filters">
        <Button label={`Delete and block ${accounts}`} variant="destructive" size="md" isDisabled={!count} onClick={() => setIsDeleting(true)} />
        <p className="app-meta">{total > people.length ? 'These are the ones on this page. ' : ''}Untick anyone who looks real.</p>
      </div>
      <div className="adm-table">
        <table>
          <thead>
            <tr>
              <th scope="col">
                <label className="app-tick">
                  <input type="checkbox" checked={count > 0 && count === free.length} onChange={(event) => setPicked(event.target.checked ? free : [])} />
                  Name they typed
                </label>
              </th>
              <th scope="col">Email</th>
              <th scope="col">Joined</th>
            </tr>
          </thead>
          <tbody>
            {people.map((person) => (
              <tr key={person.id}>
                <th scope="row">
                  <label className="app-tick">
                    <input
                      type="checkbox"
                      disabled={person.tickets > 0}
                      checked={picked.includes(person.id)}
                      onChange={(event) => setPicked((now) => (event.target.checked ? [...now, person.id] : now.filter((id) => id !== person.id)))}
                    />
                    <span className="adm-spam-name">{person.full_name}</span>
                  </label>
                </th>
                <td>
                  {person.email}
                  {person.tickets ? (
                    <small>
                      Has a ticket. <Link href={`/admin/people/${person.id}`}>Check by hand</Link>
                    </small>
                  ) : null}
                </td>
                <td>{ukDate(person.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ConfirmDelete
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        title={accounts}
        consequence="Their sign-in, progress and details are removed from Supabase, and their emails cannot sign up again."
        onConfirm={async () => {
          const result = await deletePeople(picked, { block: true, withTickets: false });
          if (!result.success) return result.error;
          toast({ body: result.notice ?? 'Deleted', isAutoHide: false });
          router.refresh();
          return null;
        }}
      />
    </>
  );
}
