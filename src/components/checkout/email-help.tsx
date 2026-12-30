'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { changeOrderEmail, sendOrderAgain, type NoteResult } from './actions';

/** Sends the email again, or to another address if the first was mistyped. */
export function EmailHelp({ order, email, canChange }: { order: string; email: string; canChange: boolean }): React.ReactElement {
  const router = useRouter();
  const [isChanging, setIsChanging] = useState(false);
  const [typed, setTyped] = useState(email);
  const [note, setNote] = useState<{ isError: boolean; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (work: () => Promise<NoteResult>, done: string): void => {
    setNote(null);
    startTransition(async () => {
      const result = await work().catch((): NoteResult => ({ ok: false, error: 'Something went wrong. Please try again.' }));
      setNote(result.ok ? { isError: false, text: done } : { isError: true, text: result.error });
      if (!result.ok) return;
      setIsChanging(false);
      router.refresh();
    });
  };

  return (
    <section className="mu-email-help">
      <h2>Nothing there?</h2>
      <p>Look in your spam folder first. University inboxes can take longer.</p>
      {isChanging ? (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            run(() => changeOrderEmail(order, typed), `Sent to ${typed.trim()}.`);
          }}
        >
          <TextInput label="The right email" type="email" size="lg" width="100%" autoComplete="email" value={typed} onChange={setTyped} />
          <div>
            <Button type="submit" label="Send it here" variant="primary" isLoading={isPending} />
            <Button type="button" label="Cancel" variant="ghost" onClick={() => setIsChanging(false)} />
          </div>
        </form>
      ) : (
        <div>
          <Button label="Send it again" variant="secondary" isLoading={isPending} onClick={() => run(() => sendOrderAgain(order), `Sent again to ${email}.`)} />
          {canChange ? <Button label="The email is wrong" variant="ghost" onClick={() => setIsChanging(true)} /> : null}
        </div>
      )}
      <p role="status" className={note?.isError ? 'mu-error' : 'mu-ok'}>
        {note?.text}
      </p>
    </section>
  );
}
