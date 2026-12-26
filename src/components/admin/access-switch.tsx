'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { setAdmin } from '@/app/admin/people/actions';

export function AccessSwitch({ personId, name, isAdmin, isMe }: { personId: string; name: string; isAdmin: boolean; isMe: boolean }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (isMe) return <p className="app-meta">This is you. Another admin has to change your access.</p>;
  return (
    <>
      <Button label={isAdmin ? 'Remove admin access' : 'Make an admin'} variant="secondary" size="md" onClick={() => setIsOpen(true)} />
      <AlertDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title={isAdmin ? `Remove ${name}’s admin access?` : `Make ${name} an admin?`}
        description={
          isAdmin
            ? 'They go back to being a learner straight away. Nothing they made is deleted.'
            : 'They will be able to change and delete everything here, see everyone’s details, and add or remove other admins.'
        }
        actionLabel={isAdmin ? 'Remove access' : 'Make admin'}
        actionVariant={isAdmin ? 'destructive' : 'primary'}
        cancelLabel="Cancel"
        isActionLoading={busy}
        onAction={async () => {
          setBusy(true);
          const result = await setAdmin(personId, !isAdmin).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
          setBusy(false);
          setIsOpen(false);
          toast(result.success ? { body: isAdmin ? 'Admin access removed' : `${name} is now an admin` } : { body: result.error, type: 'error' });
          router.refresh();
        }}
      />
    </>
  );
}
