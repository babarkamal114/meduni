import { createAdminClient } from '@/lib/supabase/admin';
import { titleToSlug } from '@/lib/utils/slug';

/** An address made from the title, with a number added if it is taken. */
export async function freeSlug(table: string, title: string): Promise<string> {
  const base = titleToSlug(title) || 'untitled';
  const { data } = await (createAdminClient() as any).from(table).select('slug').like('slug', `${base}%`);
  const taken = new Set(((data ?? []) as { slug: string }[]).map((row) => row.slug));
  if (!taken.has(base)) return base;
  let number = 2;
  while (taken.has(`${base}-${number}`)) number += 1;
  return `${base}-${number}`;
}

export function saveError(error: { code?: string; message: string }): { success: false; error: string; fieldErrors?: Record<string, string[]> } {
  if (error.code === '23505') return { success: false, error: 'That web address is already in use.', fieldErrors: { slug: ['Something else already uses this address'] } };
  console.error('[admin] save failed:', error.message);
  return { success: false, error: 'It could not be saved. Your changes are still here, so try again.' };
}

export async function nextPosition(table: string, narrow: (query: any) => any = (query) => query): Promise<number> {
  const { data } = await narrow((createAdminClient() as any).from(table).select('sort_order')).order('sort_order', { ascending: false }).limit(1);
  return ((data?.[0]?.sort_order as number | undefined) ?? -1) + 1;
}
