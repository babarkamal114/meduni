'use client';

import { Button } from '@astryxdesign/core/Button';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { Editor } from './use-editor';

interface SaveBarProps<T> {
  editor: Editor<T>;
  label?: string;
  /** Learners can see this already, so saving changes what they see. */
  isLive?: boolean;
  /** A second way to save, such as saving and starting another. */
  also?: { label: string; onClick: () => void };
}

export function SaveBar<T>({ editor, label = 'Save changes', isLive = false, also }: SaveBarProps<T>): React.ReactElement {
  const { dirty, saving, isNew, error, submit } = editor;
  return (
    <div className="adm-save">
      <p role={error ? 'alert' : 'status'} className={error ? 'is-error' : ''}>
        {error ? (
          <>
            <AppIcon name="warning" size={19} /> {error}
          </>
        ) : dirty ? (
          isLive ? 'Not saved yet. Learners see your changes as soon as you save.' : 'Changes not saved yet'
        ) : isNew ? (
          'It saves as a draft, so nobody sees it until you publish'
        ) : (
          'All changes saved'
        )}
      </p>
      <div>
        {also ? <Button label={also.label} variant="secondary" size="md" isDisabled={!dirty || saving} onClick={also.onClick} /> : null}
        <Button label={isNew ? 'Save draft' : label} variant="primary" size="md" isLoading={saving} isDisabled={!dirty} onClick={() => void submit()} />
      </div>
    </div>
  );
}
