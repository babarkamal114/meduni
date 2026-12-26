'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { Button } from '@astryxdesign/core/Button';
import { resendVerificationEmail } from '@/app/(auth)/actions/resend-verification';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { useStageProgress } from '@/components/auth/auth-stage';

export function ResendLink(): React.ReactElement {
  const [isPending, startTransition] = useTransition();
  const [wait, setWait] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  useStageProgress(0.8);

  useEffect(() => {
    if (wait === 0) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  const resend = (): void =>
    startTransition(async () => {
      const result = await resendVerificationEmail();
      setMessage(result.success ? { ok: true, text: 'A new link is on its way.' } : { ok: false, text: result.error ?? 'The email could not be sent.' });
      if (result.success) setWait(60);
    });

  return (
    <div className="auth-form">
      <p role="status" className={message ? (message.ok ? 'mu-ok' : 'mu-error') : 'mu-visually-hidden'}>
        {message?.text}
      </p>
      <Button label={wait ? `Send again in ${wait} s` : 'Send the link again'} variant="secondary" size="lg" width="100%" isLoading={isPending} isDisabled={wait > 0} onClick={resend} />
      <p>
        Already verified? <Link href="/sign-in">Sign in</Link>
      </p>
      <form action={logoutAction}>
        <button type="submit" className="app-textlink">
          Use a different account
        </button>
      </form>
    </div>
  );
}
