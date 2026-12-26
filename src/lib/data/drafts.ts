import { cache } from 'react';
import { getSiteSetting, updateSiteSetting } from '@/lib/data/settings';
import { getUser } from '@/lib/auth/getUser';

/**
 * Drafts are kept as a list of ids in site_settings, so hiding something needs
 * no database change. Anything not on the list is live.
 */
const KEY = 'drafts';

export const getDraftIds = cache(async (): Promise<Set<string>> => {
  const ids = await getSiteSetting<string[]>(KEY);
  return new Set(Array.isArray(ids) ? ids : []);
});

export async function setDraft(ids: string[], draft: boolean): Promise<{ error: string | null }> {
  const now = await getSiteSetting<string[]>(KEY);
  const next = new Set(Array.isArray(now) ? now : []);
  ids.forEach((id) => (draft ? next.add(id) : next.delete(id)));
  const { error } = await updateSiteSetting(KEY, [...next]);
  return { error: error ?? null };
}

const viewerIsAdmin = cache(async (): Promise<boolean> => (await getUser())?.role === 'admin');

/** True when this visitor should not see the item. Admins can open drafts to preview them. */
export async function isHidden(id: string): Promise<boolean> {
  return (await getDraftIds()).has(id) && !(await viewerIsAdmin());
}
