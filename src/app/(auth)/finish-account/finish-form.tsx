'use client';

import { useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useStageProgress } from '@/components/auth/auth-stage';
import { PasswordField } from '@/components/auth/password-field';
import { finishAccount } from './actions';

export function FinishForm({ token, email, needsName, next }: { token: string; email: string; needsName: boolean; next?: string }): React.ReactElement {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ text: string; isName?: boolean }>();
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
          const result = await finishAccount({ token, password, name: needsName ? name : undefined, next });
          if (result?.error) setError({ text: result.error, isName: result.isName });
        });
      }}
    >
      {/* Shown so that password managers save the email with the password. */}
      <TextInput label="Email address" type="email" size="lg" width="100%" autoComplete="username" value={email} onChange={() => undefined} isDisabled />
      {needsName ? (
        <TextInput label="Full name" description="As it should appear on your certificates" size="lg" width="100%" autoComplete="name" value={name} onChange={setName} status={error?.isName ? { type: 'error', message: error.text } : undefined} />
      ) : null}
      <PasswordField label="Password" value={password} onChange={setPassword} autoComplete="new-password" error={error?.isName ? undefined : error?.text} meter />
      <Button type="submit" label="Save and open" variant="primary" size="lg" width="100%" isLoading={isPending} />
    </form>
  );
}
