'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@astryxdesign/core/Toast';
import { publishTree } from '@/app/admin/learning/actions';

/** One click to publish a draft from a list, without opening it. */
export function QuickPublish({ kind, id, title, label = 'Publish' }: { kind: 'module' | 'lesson'; id: string; title: string; label?: string }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      className="quick-publish"
      aria-label={`${label}: ${title}`}
      disabled={busy}
      onClick={() =>
        start(async () => {
          const result = await publishTree(kind, id).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
          toast(result.success ? { body: ('notice' in result && result.notice) || 'Published' } : { body: result.error, type: 'error' });
          if (result.success) router.refresh();
        })
      }
    >
      {busy ? 'Publishing' : label}
    </button>
  );
}
