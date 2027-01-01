'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { TextArea } from '@astryxdesign/core/TextArea';
import { invitePeople } from '@/app/admin/invite-actions';
import type { Invited } from '@/lib/orders/invites';
import type { ProductKind } from '@/lib/orders/paths';

const SAYS: [Invited['outcome'], (count: number, kind: ProductKind) => string][] = [
  ['invited', (count) => (count === 1 ? 'Invited, and the email is on its way' : `${count} people invited, and the emails are on their way`)],
  ['unsent', () => 'Added, but the email could not be sent. Use “Send invite again” in the list'],
  ['already', (_, kind) => (kind === 'course' ? 'Already on this course, so nothing was sent' : 'Already have a ticket, so nothing was sent')],
  ['blocked', () => 'Blocked from signing up. Unblock them in People first'],
  ['failed', () => 'Not invited, because something went wrong. Try these again'],
];

/** Invites people to a paid webinar or course with nothing to pay. */
export function InviteForm({ kind, id, isDraft }: { kind: ProductKind; id: string; isDraft: boolean }): React.ReactElement {
  const router = useRouter();
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<Invited[]>([]);
  const [busy, start] = useTransition();
  return (
    <section className="adm-invite" id="invite">
      <h2>Invite people for free</h2>
      {isDraft ? (
        <p>Publish this {kind} first, then you can invite people. The email takes them straight to it.</p>
      ) : (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setError(null);
            setResults([]);
            start(async () => {
              const result = await invitePeople(kind, id, typed).catch(() => ({ error: 'That did not work. Check the list below before you try again.' }));
              if ('error' in result) return setError(result.error);
              setResults(result.results);
              setTyped(result.results.filter(({ outcome }) => outcome === 'failed').map(({ email }) => email).join('\n'));
              router.refresh();
            });
          }}
        >
          <p>They get {kind === 'course' ? 'the whole course' : 'a full ticket, including the replay,'} and pay nothing. Anyone without an account gets one, and chooses a password from the email.</p>
          <TextArea label="Email addresses" description="One or more. Put each on a new line, or use commas." rows={3} width="100%" value={typed} onChange={setTyped} status={error ? { type: 'error', message: error } : undefined} />
          <Button type="submit" label="Send free invite" variant="primary" size="md" isLoading={busy} isDisabled={!typed.trim()} />
        </form>
      )}
      <div role="status">
        {results.length ? (
          <ul>
            {SAYS.map(([outcome, say]) => {
              const group = results.filter((item) => item.outcome === outcome);
              return group.length ? (
                <li key={outcome} className={outcome === 'invited' ? 'is-good' : ''}>
                  <strong>{say(group.length, kind)}.</strong> {group.map(({ email }) => email).join(', ')}
                </li>
              ) : null;
            })}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
