'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { sendTest } from '@/app/admin/emails/actions';

export function SendTest({ id }: { id: string }): React.ReactElement {
  const router = useRouter();
  const [isPending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <div className="adm-send-test">
      <Button
        label="Send me a test"
        variant="secondary"
        size="md"
        isLoading={isPending}
        onClick={() =>
          start(async () => {
            const answer = await sendTest(id).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
            setResult(answer.success ? { ok: true, text: answer.notice ?? 'Sent.' } : { ok: false, text: answer.error });
            router.refresh();
          })
        }
      />
      <p role="status" className={result ? (result.ok ? 'mu-ok' : 'mu-error') : 'mu-visually-hidden'}>
        {result?.text}
      </p>
    </div>
  );
}
