'use client';

import { useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { useStageProgress } from '@/components/auth/auth-stage';
import { PasswordField } from '@/components/auth/password-field';
import { updatePassword } from './actions';

export function UpdatePasswordForm(): React.ReactElement {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  useStageProgress(Math.min(password.length / 12, 1));
  return (
    <form
      className="auth-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setError(undefined);
        startTransition(async () => {
          const result = await updatePassword(password);
          if (result?.error) setError(result.error);
        });
      }}
    >
      <PasswordField label="New password" value={password} onChange={setPassword} autoComplete="new-password" error={error} meter />
      <Button type="submit" label="Save new password" variant="primary" size="lg" width="100%" isLoading={isPending} />
    </form>
  );
}
