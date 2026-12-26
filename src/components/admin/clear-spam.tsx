'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { clearSpam } from '@/app/admin/people/actions';
import { ConfirmDelete } from './confirm-delete';

/** Clears every account that looks like spam, a batch at a time, with a count and a way to stop. */
export function ClearSpam({ total }: { total: number }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [isAsking, setIsAsking] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [tally, setTally] = useState({ deleted: 0, kept: 0, failed: 0 });
  const [message, setMessage] = useState<string | null>(null);
  // The list shrinks as it goes, so remember how long it was at the start.
  const [goal, setGoal] = useState(total);
  const place = useRef('');
  const stopping = useRef(false);
  // Leaving the page stops it, because nobody could see it or stop it after that.
  useEffect(() => () => void (stopping.current = true), []);

  const run = async (): Promise<void> => {
    stopping.current = false;
    place.current = '';
    setGoal(total);
    setMessage(null);
    setTally({ deleted: 0, kept: 0, failed: 0 });
    setIsRunning(true);
    let ending = 'Stopped.';
    let deleted = 0;
    while (!stopping.current) {
      const result = await clearSpam(place.current).catch(() => ({ error: 'The connection dropped. Try again to carry on.' }));
      if ('error' in result) {
        ending = result.error;
        break;
      }
      place.current = result.after;
      deleted += result.deleted;
      setTally((now) => ({ deleted: now.deleted + result.deleted, kept: now.kept + result.kept, failed: now.failed + result.failed }));
      if (result.isDone) {
        ending = 'Finished.';
        break;
      }
    }
    setIsRunning(false);
    setMessage(ending);
    // The panel goes away once the list is short, so say how it went here too.
    toast({ body: `${ending} ${deleted.toLocaleString('en-GB')} deleted.`, isAutoHide: false });
    router.refresh();
  };

  const seen = tally.deleted + tally.kept + tally.failed;
  const n = (value: number): string => value.toLocaleString('en-GB');
  return (
    <section className="adm-clear">
      <div>
        <h2>{isRunning ? 'Deleting spam accounts' : `Delete all ${n(total)} at once`}</h2>
        <p role="status">
          {isRunning || message
            ? `${message ?? 'Keep this page open.'} ${n(tally.deleted)} deleted${tally.kept ? `, ${n(tally.kept)} kept` : ''}${tally.failed ? `, ${n(tally.failed)} could not be deleted` : ''}.`
            : 'Look through a few pages first. Anyone with a ticket or a finished lesson is kept.'}
        </p>
        {isRunning ? <progress max={goal} value={seen} aria-label="Accounts checked" /> : null}
      </div>
      {isRunning ? (
        <Button label="Stop" variant="secondary" size="md" onClick={() => (stopping.current = true)} />
      ) : (
        <Button label="Delete all" variant="destructive" size="md" onClick={() => setIsAsking(true)} />
      )}
      <ConfirmDelete
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        title={`${n(total)} spam accounts`}
        consequence="Every account with a link, an emoji or a very long text as its name is removed from Supabase, except admins and anyone with a ticket or a finished lesson."
        onConfirm={async () => {
          void run();
          return null;
        }}
      />
    </section>
  );
}
