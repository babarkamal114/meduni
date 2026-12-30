'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DropdownMenu, type DropdownMenuOption } from '@astryxdesign/core/DropdownMenu';
import { useToast } from '@astryxdesign/core/Toast';
import { deleteItem, setLive, type AdminKind } from '@/app/admin/actions';
import { deleteCourseAndContents, publishTree } from '@/app/admin/learning/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import type { AdminActionResult } from '@/types/actions';
import { ConfirmDelete } from './confirm-delete';
import { saveOpenForm } from './use-editor';

export interface ItemMenuProps {
  kind: AdminKind;
  id: string;
  title: string;
  isDraft: boolean;
  viewHref: string;
  consequence?: string;
  /** Page to open once it is deleted. */
  afterDelete?: string;
  duplicate?: () => Promise<AdminActionResult>;
  duplicatedHref?: (id: string) => string;
  extra?: DropdownMenuOption[];
  /** For a course or module: lessons and modules inside that are still drafts. */
  draftsInside?: number;
  /** For a course: the offer to delete what it holds as well. */
  deleteInside?: { label: string; consequence: string };
}

export function ItemMenu({ kind, id, title, isDraft, viewHref, consequence, afterDelete, duplicate, duplicatedHref, extra = [], draftsInside = 0, deleteInside }: ItemMenuProps): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [isDeleting, setIsDeleting] = useState(false);

  const run = async (action: () => Promise<AdminActionResult>, done: string, saveFirst = true): Promise<AdminActionResult | null> => {
    if (saveFirst && !(await saveOpenForm())) return null;
    const result = await action().catch((): AdminActionResult => ({ success: false, error: 'That did not work. Check your connection and try again.' }));
    toast(result.success ? { body: result.notice ?? done } : { body: result.error, type: 'error' });
    if (!result.success) return null;
    router.refresh();
    return result;
  };

  const items = [
    ...extra,
    { label: isDraft ? 'Preview' : 'Open as a learner', href: viewHref, target: '_blank', rel: 'noopener' },
    {
      label: 'Copy link',
      onClick: () =>
        void navigator.clipboard
          .writeText(new URL(viewHref, window.location.origin).href)
          .then(() => toast({ body: 'Link copied' }))
          .catch(() => toast({ body: 'The browser blocked copying. Open the page and copy its address.', type: 'error' })),
    },
    ...(duplicate
      ? [
          {
            label: 'Duplicate',
            onClick: () =>
              void run(duplicate, 'Copied as a draft').then((result) => {
                if (result?.success && result.id && duplicatedHref) router.push(duplicatedHref(result.id));
              }),
          },
        ]
      : []),
    ...(draftsInside && (kind === 'course' || kind === 'module') ? [{ label: isDraft ? 'Publish with its lessons' : 'Publish the drafts inside', onClick: () => void run(() => publishTree(kind, id), 'Published') }] : []),
    isDraft && draftsInside
      ? null
      : isDraft
      ? { label: 'Publish', onClick: () => void run(() => setLive(kind, id, true), 'Published') }
      : { label: 'Move to drafts', onClick: () => void run(() => setLive(kind, id, false), 'Moved to drafts. Learners cannot see it now.', false) },
    { type: 'divider' as const },
    { label: 'Delete', variant: 'destructive', onClick: () => setIsDeleting(true) },
  ].filter((item) => item !== null) as DropdownMenuOption[];

  return (
    <>
      <DropdownMenu
        items={items}
        alignment="end"
        menuWidth={210}
        renderTrigger={(props) => (
          <button type="button" className="adm-more" aria-label={`More for ${title}`} {...props}>
            <AppIcon name="more" />
          </button>
        )}
      />
      <ConfirmDelete
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        title={title}
        consequence={consequence}
        extra={deleteInside}
        onConfirm={async (withExtra) => {
          const result = await (withExtra ? deleteCourseAndContents(id) : deleteItem(kind, id));
          if (!result.success) return result.error;
          toast({ body: 'Deleted' });
          if (afterDelete) router.replace(afterDelete);
          else router.refresh();
          return null;
        }}
      />
    </>
  );
}
