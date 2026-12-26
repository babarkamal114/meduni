'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useStageProgress } from '@/components/auth/auth-stage';
import { requestPasswordReset } from './actions';

export function ResetPasswordForm(): React.ReactElement {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  useStageProgress(sentTo ? 1 : email.includes('@') ? 0.5 : 0);

  const submit = (event: React.FormEvent): void => {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await requestPasswordReset(email.trim());
      if (result.success) setSentTo(email.trim());
      else setError(result.error ?? 'The email could not be sent. Try again.');
    });
  };

  if (sentTo) {
    return (
      <div className="auth-form">
        <p role="status" className="app-notice">
          If {sentTo} has a MedUni account, a reset link is on its way. Open it in this browser.
        </p>
        <Button label="Use a different email" variant="secondary" size="lg" width="100%" onClick={() => setSentTo(null)} />
        <p>
          <Link href="/sign-in">Back to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <TextInput
        label="Email address"
        type="email"
        size="lg"
        width="100%"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        status={error ? { type: 'error', message: error } : undefined}
      />
      <Button type="submit" label="Send reset link" variant="primary" size="lg" width="100%" isLoading={isPending} />
      <p>
        Remembered it? <Link href="/sign-in">Sign in</Link>
      </p>
    </form>
  );
}
