'use client';

import { useState, useTransition } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { sendNewCode } from '@/app/(auth)/verify-email/actions';
import { AppIcon } from './app-icon';

/** Shown on every dashboard page until someone has confirmed their email. */
export function ConfirmEmail({ email }: { email: string }): React.ReactElement {
  const router = useRouter();
  const pathname = usePathname();
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const page = `/verify-email?redirect=${encodeURIComponent(pathname)}`;
  return (
    <section className="app-confirm" aria-label="Confirm your email">
      <AppIcon name="warning" size={26} />
      <div>
        <h2>Confirm your email</h2>
        <p>We need to know that {email} is yours. Until then you cannot join webinars or watch replays, and your tickets and certificates could go to the wrong address.</p>
        {error ? (
          <p role="alert" className="mu-error">
            {error}
          </p>
        ) : null}
      </div>
      <Button
        label="Email me a code"
        variant="primary"
        size="md"
        isLoading={busy}
        onClick={() =>
          start(async () => {
            setError(null);
            const result = await sendNewCode().catch(() => ({ success: false as const, error: 'The email could not be sent. Check your connection and try again.' }));
            // A code sent moments ago still works, so go to the page that takes it.
            if (result.success || ('isRecent' in result && result.isRecent)) router.push(page);
            else setError(result.error);
          })
        }
      />
    </section>
  );
}
