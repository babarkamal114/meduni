'use client';

import { useEffect, useRef, useState } from 'react';
import { useToast } from '@astryxdesign/core/Toast';
import { reorder, type AdminKind } from '@/app/admin/actions';
import { AppIcon } from '@/components/dashboard/app-icon';

interface SortListProps {
  kind: AdminKind;
  className: string;
  items: { id: string; title: string; content: React.ReactNode }[];
  /** Filtered lists cannot be reordered, because the hidden rows would move too. */
  isLocked?: boolean;
}

/** A list that saves its order. Drag a handle, or focus one and use the arrow keys. */
export function SortList({ kind, className, items, isLocked = false }: SortListProps): React.ReactElement {
  const toast = useToast();
  const [order, setOrder] = useState<string[]>(() => items.map((item) => item.id));
  const [dragging, setDragging] = useState<string | null>(null);
  const [spoken, setSpoken] = useState('');
  const list = useRef<HTMLOListElement>(null);
  const orderRef = useRef(order);
  orderRef.current = order;
  const saved = useRef(order);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ids = items.map((item) => item.id).join();
  useEffect(() => {
    saved.current = ids ? ids.split(',') : [];
    setOrder(saved.current);
  }, [ids]);

  const move = (id: string, to: number): void => {
    const now = orderRef.current;
    const from = now.indexOf(id);
    if (to < 0 || to >= now.length || from === to) return;
    const next = now.filter((item) => item !== id);
    next.splice(to, 0, id);
    orderRef.current = next;
    setOrder(next);
  };

  const store = async (): Promise<void> => {
    const next = orderRef.current;
    if (next.join() === saved.current.join()) return;
    const result = await reorder(kind, next).catch(() => ({ success: false as const, error: 'The new order could not be saved.' }));
    if (result.success) {
      saved.current = next;
      toast({ body: 'Order saved' });
    } else {
      setOrder(saved.current);
      toast({ body: result.error, type: 'error' });
    }
  };

  const onDrag = (id: string) => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus();
    setDragging(id);
    const onMove = (at: PointerEvent): void => {
      const rows = [...(list.current?.children ?? [])] as HTMLElement[];
      const from = orderRef.current.indexOf(id);
      // Swap only once the pointer passes a row's middle, so rows of different heights do not flicker.
      const middle = (row: HTMLElement): number => row.getBoundingClientRect().top + row.offsetHeight / 2;
      let to = from;
      while (to < rows.length - 1 && at.clientY > middle(rows[to + 1])) to += 1;
      while (to > 0 && to <= from && at.clientY < middle(rows[to - 1])) to -= 1;
      move(id, to);
      if (at.clientY > window.innerHeight - 70) window.scrollBy(0, 12);
      if (at.clientY < 130) window.scrollBy(0, -12);
    };
    const onEnd = (): void => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
      setDragging(null);
      void store();
    };
    // Listen on the window: reordering moves the handle in the page, which would end a capture.
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
  };

  const onKey = (id: string, title: string) => (event: React.KeyboardEvent) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const to = orderRef.current.indexOf(id) + (event.key === 'ArrowUp' ? -1 : 1);
    if (to < 0 || to >= orderRef.current.length) return;
    move(id, to);
    setSpoken(`${title}, position ${to + 1} of ${orderRef.current.length}`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void store(), 700);
  };

  const byId = new Map(items.map((item) => [item.id, item]));
  return (
    <>
      <ol className={className} ref={list}>
        {order.map((id) => {
          const item = byId.get(id);
          if (!item) return null;
          return (
            <li key={id} className={dragging === id ? 'is-dragging' : ''}>
              {isLocked ? null : (
                <button type="button" className="adm-grip" aria-label={`Move ${item.title}. Use the up and down arrow keys.`} onPointerDown={onDrag(id)} onKeyDown={onKey(id, item.title)}>
                  <AppIcon name="grip" />
                </button>
              )}
              {item.content}
            </li>
          );
        })}
      </ol>
      <p className="mu-visually-hidden" aria-live="polite">
        {spoken}
      </p>
    </>
  );
}
