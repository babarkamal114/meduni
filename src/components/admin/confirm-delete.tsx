'use client';

import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { TextInput } from '@astryxdesign/core/TextInput';

interface ConfirmDeleteProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  /** What goes with it. When people lose something, they must type to confirm. */
  consequence?: string;
  action?: string;
  /** Something extra to delete with it, and what that would cost. */
  extra?: { label: string; consequence: string };
  onConfirm: (withExtra: boolean) => Promise<string | null>;
}

export function ConfirmDelete({ isOpen, onClose, title, consequence: usual, action = 'Delete', extra, onConfirm }: ConfirmDeleteProps): React.ReactElement {
  const [typed, setTyped] = useState('');
  const [withExtra, setWithExtra] = useState(false);
  const consequence = withExtra ? extra?.consequence : usual;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const word = action.toLowerCase();
  const close = (): void => {
    if (busy) return;
    setTyped('');
    setError(null);
    setWithExtra(false);
    onClose();
  };
  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && close()} width={460} padding={6} aria-label={`${action} ${title}`}>
      <form
        className="adm-dialog"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          const problem = await onConfirm(withExtra).catch(() => 'That did not work. Try again.');
          setBusy(false);
          setError(problem);
          if (!problem) {
            setTyped('');
            onClose();
          }
        }}
      >
        <h2>
          {action} “{title}”?
        </h2>
        {consequence ? <p className="app-notice is-error">{consequence}</p> : null}
        {extra ? (
          <label className="app-tick">
            <input type="checkbox" checked={withExtra} onChange={(event) => setWithExtra(event.target.checked)} />
            <span>{extra.label}</span>
          </label>
        ) : null}
        <p>This cannot be undone.</p>
        {consequence ? <TextInput label={`Type “${word}” to confirm`} value={typed} onChange={setTyped} width="100%" autoComplete="off" /> : null}
        {error ? (
          <p className="adm-problem" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mu-actions">
          <Button type="submit" label={action} variant="destructive" size="md" isLoading={busy} isDisabled={Boolean(consequence) && typed.trim().toLowerCase() !== word} />
          <Button label="Keep it" variant="secondary" size="md" onClick={close} />
        </div>
      </form>
    </Dialog>
  );
}
