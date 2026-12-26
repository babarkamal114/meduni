'use client';

import { Button } from '@astryxdesign/core/Button';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { Editor } from './use-editor';

export function SaveBar<T>({ editor, label = 'Save changes' }: { editor: Editor<T>; label?: string }): React.ReactElement {
  const { dirty, saving, isNew, error, submit } = editor;
  return (
    <div className="adm-save">
      <p role={error ? 'alert' : 'status'} className={error ? 'is-error' : ''}>
        {error ? (
          <>
            <AppIcon name="warning" size={19} /> {error}
          </>
        ) : dirty ? (
          'Changes not saved yet'
        ) : isNew ? (
          'It saves as a draft, so nobody sees it until you publish'
        ) : (
          'All changes saved'
        )}
      </p>
      <Button label={isNew ? 'Save draft' : label} variant="primary" size="md" isLoading={saving} isDisabled={!dirty} onClick={() => void submit()} />
    </div>
  );
}
