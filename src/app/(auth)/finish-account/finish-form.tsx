'use client';

import { useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useStageProgress } from '@/components/auth/auth-stage';
import { PasswordField } from '@/components/auth/password-field';
import { finishAccount } from './actions';

export function FinishForm({ token, email, next }: { token: string; email: string; next?: string }): React.ReactElement {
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
          const result = await finishAccount({ token, password, next });
          if (result?.error) setError(result.error);
        });
      }}
    >
      {/* Shown so that password managers save the email with the password. */}
      <TextInput label="Email address" type="email" size="lg" width="100%" autoComplete="username" value={email} onChange={() => undefined} isDisabled />
      <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="new-password" error={error} meter />
      <Button type="submit" label="Save and open my session" variant="primary" size="lg" width="100%" isLoading={isPending} />
    </form>
  );
}
