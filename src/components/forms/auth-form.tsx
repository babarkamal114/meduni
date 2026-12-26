'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useStageProgress } from '@/components/auth/auth-stage';
import { HumanCheck } from '@/components/auth/human-check';
import { PasswordField } from '@/components/auth/password-field';
import type { AuthActionResult } from '@/types/actions';

interface AuthFormProps {
  action: (formData: FormData) => Promise<AuthActionResult>;
  mode: 'signin' | 'signup';
  redirect?: string | null;
}

const looksLikeEmail = (value: string): boolean => /^\S+@\S+\.\S+$/.test(value);

export function AuthForm({ action, mode, redirect }: AuthFormProps): React.ReactElement {
  const signingUp = mode === 'signup';
  const [values, setValues] = useState({ full_name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const openedAt = useRef(0);
  const trap = useRef<HTMLInputElement>(null);
  const [human, setHuman] = useState('');
  const [wantsNews, setWantsNews] = useState(false);
  const [round, setRound] = useState(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  const steps = [looksLikeEmail(values.email), signingUp ? values.password.length >= 8 : values.password.length > 0];
  if (signingUp) steps.push(values.full_name.trim().length > 1);
  useStageProgress(steps.filter(Boolean).length / steps.length);

  const set = (field: keyof typeof values) => (value: string): void => {
    setValues((now) => ({ ...now, [field]: value }));
    setErrors(({ [field]: _cleared, ...rest }) => rest);
  };

  const submit = (event: React.FormEvent): void => {
    event.preventDefault();
    setProblem(null);
    setErrors({});
    const data = new FormData();
    data.set('email', values.email.trim());
    data.set('password', values.password);
    if (signingUp) {
      data.set('full_name', values.full_name.trim());
      data.set('website', trap.current?.value ?? '');
      data.set('seconds', String((Date.now() - openedAt.current) / 1000));
      data.set('human', human);
      if (wantsNews) data.set('news', 'on');
    }
    if (redirect) data.set('redirect', redirect);
    startTransition(async () => {
      const result = await action(data);
      if (!result || result.success) return;
      setHuman('');
      setRound((now) => now + 1);
      setErrors(result.fieldErrors ?? {});
      setProblem(result.error || null);
    });
  };

  const status = (field: string): { type: 'error'; message: string } | undefined =>
    errors[field] ? { type: 'error', message: errors[field][0] } : undefined;
  const other = `${signingUp ? '/sign-in' : '/sign-up'}${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {problem ? (
        <p role="alert" className="app-notice is-error">
          {problem}
        </p>
      ) : null}
      {signingUp ? (
        <TextInput
          label="Full name"
          description="This is the name on your certificates."
          size="lg"
          width="100%"
          autoComplete="name"
          value={values.full_name}
          onChange={set('full_name')}
          status={status('full_name')}
        />
      ) : null}
      <TextInput
        label="Email address"
        type="email"
        size="lg"
        width="100%"
        autoComplete="email"
        value={values.email}
        onChange={set('email')}
        status={status('email')}
      />
      <PasswordField
        label="Password"
        value={values.password}
        onChange={set('password')}
        autoComplete={signingUp ? 'new-password' : 'current-password'}
        error={errors.password?.[0]}
        meter={signingUp}
      />
      {signingUp ? null : (
        <p>
          <Link href="/reset-password">Forgotten your password?</Link>
        </p>
      )}
      {signingUp ? (
        <>
          {/* People never see this box. Bots fill in every field they find. */}
          <div className="mu-visually-hidden" aria-hidden="true">
            <label>
              Website
              <input ref={trap} name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="app-tick">
            <input type="checkbox" checked={wantsNews} onChange={(event) => setWantsNews(event.target.checked)} />
            Email me about new webinars and courses
          </label>
          <HumanCheck round={round} onToken={setHuman} />
        </>
      ) : null}
      <Button type="submit" label={signingUp ? 'Create account' : 'Sign in'} variant="primary" size="lg" width="100%" isLoading={isPending} />
      {signingUp ? (
        <p className="auth-terms">
          By creating an account you agree to our <Link href="/terms">terms</Link>. Our <Link href="/privacy">privacy policy</Link> explains how we use your details.
        </p>
      ) : null}
      <p>
        {signingUp ? 'Already have an account?' : 'New to MedUni?'} <Link href={other}>{signingUp ? 'Sign in' : 'Create a free account'}</Link>
      </p>
    </form>
  );
}
