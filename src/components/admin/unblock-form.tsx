'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { allowEmail } from '@/app/admin/people/actions';

export function UnblockForm(): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        start(async () => {
          const result = await allowEmail(email).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
          if (!result.success) return setError(result.error);
          setEmail('');
          toast({ body: 'They can sign up again' });
          router.refresh();
        });
      }}
    >
      <TextInput label="Unblock an email" type="email" description="We keep a scrambled copy, not the address, so type it in full." width="100%" value={email} onChange={setEmail} status={error ? { type: 'error', message: error } : undefined} />
      <Button type="submit" label="Unblock" variant="secondary" size="md" isLoading={busy} isDisabled={!email.trim()} />
    </form>
  );
}
