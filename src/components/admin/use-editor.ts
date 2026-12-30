'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@astryxdesign/core/Toast';
import type { AdminActionResult } from '@/types/actions';

interface EditorOptions<T> {
  initial: T;
  save: (values: T) => Promise<AdminActionResult>;
  /** Where to go after the first save. Leave out when editing something that exists. */
  createdHref?: (id: string) => string;
}

export interface Editor<T> {
  values: T;
  set: (change: Partial<T>) => void;
  dirty: boolean;
  saving: boolean;
  isNew: boolean;
  error: string | null;
  status: (field: string) => { type: 'error'; message: string } | undefined;
  /** Saves. After a first save it opens the new item, or `then` when given. */
  submit: (then?: (id: string) => string) => Promise<boolean>;
}

/** The form open on this page, so buttons outside it, such as Publish, never act on an old copy. */
let open: { dirty: boolean; submit: () => Promise<boolean> } | null = null;
const listeners = new Set<() => void>();
const setOpen = (next: typeof open): void => {
  open = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True while the form on this page has changes that are not saved. */
export const useUnsaved = (): boolean => useSyncExternalStore(subscribe, () => open?.dirty ?? false, () => false);

/** Saves the form on this page if it has changes. False means it could not, so stop there. */
export const saveOpenForm = async (): Promise<boolean> => !open?.dirty || open.submit();

const LEAVE = 'You have changes that are not saved. Leave without saving?';

/** Form state for the admin editors: unsaved changes, Cmd or Ctrl+S, errors and leaving safely. */
export function useEditor<T extends object>({ initial, save, createdHref }: EditorOptions<T>): Editor<T> {
  const router = useRouter();
  const toast = useToast();
  const [values, setValues] = useState(initial);
  const [base, setBase] = useState(() => JSON.stringify(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const dirty = JSON.stringify(values) !== base;

  // The server can fill things in, such as a new Zoom link. Take them unless there is unsaved work.
  const fromServer = JSON.stringify(initial);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  useEffect(() => {
    if (dirtyRef.current) return;
    setValues(JSON.parse(fromServer) as T);
    setBase(fromServer);
  }, [fromServer]);

  const set = useCallback((change: Partial<T>) => {
    setValues((now) => ({ ...now, ...change }));
    setError(null);
    setFields((now) => Object.fromEntries(Object.entries(now).filter(([key]) => !(key in change))));
  }, []);

  const submit = async (then?: (id: string) => string): Promise<boolean> => {
    if (saving) return false;
    setSaving(true);
    setError(null);
    setFields({});
    const sent = JSON.stringify(values);
    try {
      const result = await save(values);
      if (!result.success) {
        setError(result.error);
        setFields(result.fieldErrors ?? {});
        requestAnimationFrame(() => document.querySelector<HTMLElement>('main [aria-invalid="true"]')?.focus());
        return false;
      }
      setBase(sent);
      dirtyRef.current = false;
      toast({ body: result.notice ?? 'Saved', isAutoHide: !result.notice });
      if (createdHref && result.id) router.replace((then ?? createdHref)(result.id));
      else router.refresh();
      return true;
    } catch {
      setError('It could not be saved. Your changes are still here, so check your connection and try again.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    setOpen({ dirty, submit: () => submitRef.current() });
    return () => setOpen(null);
  }, [dirty]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key.toLowerCase() !== 's' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      void submitRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (event: BeforeUnloadEvent): void => event.preventDefault();
    const onClick = (event: MouseEvent): void => {
      const link = (event.target as HTMLElement).closest?.('a[href]');
      if (!link || link.getAttribute('target') === '_blank' || link.getAttribute('href')?.startsWith('#') || event.metaKey || event.ctrlKey) return;
      if (!dirtyRef.current || window.confirm(LEAVE)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [dirty]);

  return {
    values,
    set,
    dirty,
    saving,
    isNew: Boolean(createdHref),
    error,
    status: (field) => (fields[field]?.[0] ? { type: 'error', message: fields[field][0] } : undefined),
    submit,
  };
}
