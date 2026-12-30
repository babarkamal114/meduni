'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { useStageProgress } from '@/components/auth/auth-stage';
import { checkSignInCode, sendSignInCodeAgain } from '@/app/(auth)/actions/login';
import { sendNewCode, verifyCode } from '@/app/(auth)/verify-email/actions';

interface CodeFormProps {
  /** Confirming a new address, or finishing a sign-in. */
  purpose: 'confirm' | 'sign-in';
  /** False when this browser does not know who signed up, such as on another device. */
  knowsEmail: boolean;
  redirect?: string;
}

export function CodeForm({ purpose, knowsEmail, redirect }: CodeFormProps): React.ReactElement {
  const [code, setCode] = useState('');
  const [email, setEmail] = useState('');
  const [wait, setWait] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [isChecking, startCheck] = useTransition();
  const [isSending, startSend] = useTransition();
  const isSignIn = purpose === 'sign-in';
  const box = useRef<HTMLInputElement>(null);
  useStageProgress(0.6 + code.length / 15);

  useEffect(() => {
    if (wait === 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const check = (value: string): void => {
    if (isChecking) return;
    setMessage(null);
    startCheck(async () => {
      // A right code moves to another page, so there is only something to say when it is wrong.
      const result = await (isSignIn ? checkSignInCode({ code: value, redirect }) : verifyCode({ code: value, email: knowsEmail ? undefined : email, redirect })).catch((error) => {
        if (String((error as { digest?: string }).digest).startsWith('NEXT_REDIRECT')) throw error;
        return { error: 'That did not go through. Check your connection and try again.' };
      });
      if (!result?.error) return;
      setMessage({ ok: false, text: result.error });
      setCode('');
      box.current?.focus();
    });
  };

  const type = (value: string): void => {
    const digits = value.replace(/\D/g, '').slice(0, 6);
    setCode(digits);
    if (digits.length === 6 && (knowsEmail || email.includes('@'))) check(digits);
  };

  const again = (): void =>
    startSend(async () => {
      const result = await (isSignIn ? sendSignInCodeAgain() : sendNewCode(knowsEmail ? undefined : email)).catch(() => ({ success: false as const, error: 'The email could not be sent. Check your connection and try again.' }));
      setMessage(result.success ? { ok: true, text: 'A new code is on its way. Only the newest one works.' } : { ok: false, text: result.error });
      if (result.success) setWait(60);
      box.current?.focus();
    });

  return (
    <div className="auth-form">
      <form
        className="auth-form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          check(code);
        }}
      >
        {knowsEmail ? null : <TextInput label="Email address" type="email" size="lg" width="100%" autoComplete="email" value={email} onChange={setEmail} description="The one you signed up with" />}
        <label className="auth-code">
          <span>Six-digit code</span>
          <input
            ref={box}
            value={code}
            onChange={(event) => type(event.target.value)}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus={knowsEmail}
            placeholder="000000"
            aria-invalid={message?.ok === false || undefined}
            aria-describedby="code-message"
            readOnly={isChecking}
          />
        </label>
        <p id="code-message" role="status" className={message ? (message.ok ? 'mu-ok' : 'mu-error') : 'mu-visually-hidden'}>
          {message?.text}
        </p>
        <Button type="submit" label={isSignIn ? 'Sign in' : 'Confirm email'} variant="primary" size="lg" width="100%" isLoading={isChecking} isDisabled={code.length < 6} />
      </form>
      <Button label={wait ? `Send again in ${wait} s` : 'Send a new code'} variant="secondary" size="lg" width="100%" isLoading={isSending} isDisabled={wait > 0 || (!knowsEmail && !email.includes('@'))} onClick={again} />
      <form action={logoutAction}>
        <button type="submit" className="app-textlink">
          Use a different account
        </button>
      </form>
    </div>
  );
}
