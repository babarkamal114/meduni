'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CommandPalette } from '@astryxdesign/core/CommandPalette';
import { createStaticSource } from '@astryxdesign/core/Typeahead';
import { getSearchEntries, type SearchEntry } from '@/app/dashboard/actions/search';
import { AppIcon } from './app-icon';

const PAGES: SearchEntry[] = [
  ['Overview', '/dashboard'],
  ['My learning', '/dashboard/learning'],
  ['Webinars', '/dashboard/webinars'],
  ['Tickets', '/dashboard/tickets'],
  ['Certificates', '/dashboard/certificates'],
  ['Activity', '/dashboard/activity'],
  ['Settings', '/dashboard/settings'],
  ['Anatomy models', '/anatomy'],
  ['OSCE practice', '/osce-practice'],
].map(([label, href]) => ({ id: href, label, href, group: 'Pages' }));

interface SearchPaletteProps {
  pages?: SearchEntry[];
  load?: () => Promise<SearchEntry[]>;
  placeholder?: string;
}

export function SearchPalette({
  pages = PAGES,
  load = getSearchEntries,
  placeholder = 'Search lessons, cases and webinars',
}: SearchPaletteProps): React.ReactElement {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [entries, setEntries] = useState<SearchEntry[] | null>(null);

  const change = useCallback((open: boolean) => {
    setIsOpen(open);
    if (open) void load().then(setEntries).catch(() => setEntries([]));
  }, [load]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement;
      // Enter with nothing highlighted opens the first match.
      if (isOpen && event.key === 'Enter' && target.role === 'combobox' && !target.getAttribute('aria-activedescendant')) {
        target.closest('dialog')?.querySelector<HTMLElement>('[role="option"]')?.click();
        return;
      }
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      change(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [change, isOpen]);

  const items = useMemo(() => [...pages, ...(entries ?? [])], [pages, entries]);
  const source = useMemo(
    () => createStaticSource(items.map(({ id, label, group }) => ({ id, label, auxiliaryData: { group } }))),
    [items]
  );

  return (
    <>
      <button type="button" className="app-search" onClick={() => change(true)}>
        <AppIcon name="search" size={19} />
        <span>{placeholder}</span>
        <kbd>⌘K</kbd>
      </button>
      <CommandPalette
        isOpen={isOpen}
        onOpenChange={change}
        searchSource={source}
        label="Search"
        emptySearchText="Nothing matches. Try a topic or a speaker."
        onValueChange={(value) => {
          const entry = items.find((item) => item.id === value);
          if (!entry) return;
          setIsOpen(false);
          router.push(entry.href);
        }}
      />
    </>
  );
}
