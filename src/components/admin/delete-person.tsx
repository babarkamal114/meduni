'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { deletePeople } from '@/app/admin/people/actions';
import { ConfirmDelete } from './confirm-delete';

export function DeletePerson({ id, name, tickets, certificates }: { id: string; name: string; tickets: number; certificates: number }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [mode, setMode] = useState<'delete' | 'block' | null>(null);
  const loses = [tickets ? `${tickets} ${tickets === 1 ? 'ticket' : 'tickets'}` : '', certificates ? `${certificates} ${certificates === 1 ? 'certificate' : 'certificates'}` : ''].filter(Boolean).join(' and ');
  return (
    <>
      <Button label="Delete account" variant="secondary" size="md" onClick={() => setMode('delete')} />
      <Button label="Delete and block email" variant="secondary" size="md" onClick={() => setMode('block')} />
      <ConfirmDelete
        isOpen={mode !== null}
        onClose={() => setMode(null)}
        title={name.length > 60 ? `${name.slice(0, 60)}…` : name}
        consequence={`${loses ? `They lose ${loses}. This does not refund them. ` : ''}Their sign-in, progress and details are removed.${mode === 'block' ? ' Their email cannot sign up again.' : ''}`}
        onConfirm={async () => {
          const result = await deletePeople([id], { block: mode === 'block', withTickets: true });
          if (!result.success) return result.error;
          toast({ body: result.notice ?? 'Deleted' });
          router.replace('/admin/people');
          return null;
        }}
      />
    </>
  );
}
