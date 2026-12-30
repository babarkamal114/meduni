import { revalidatePath } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import { TYPES, typeOf } from './files';
import { putFile, sizeOf } from './r2';

/** Where files went before Cloudflare. */
export const OLD_BUCKET = 'learning-files';

/** Every place a file's address is kept. */
const PLACES: { table: string; columns: string[] }[] = [
  { table: 'learning_courses', columns: ['cover_url'] },
  { table: 'learning_lessons', columns: ['video_url', 'body'] },
  { table: 'learning_case_studies', columns: ['cover_image_url', 'outcome_image_url', 'outcome_body'] },
  { table: 'learning_case_study_steps', columns: ['image_url', 'narrative'] },
  { table: 'learning_content_items', columns: ['download_url', 'video_url'] },
  { table: 'webinars', columns: ['replay_url'] },
];

const db = (): any => createAdminClient();
const OLD = new RegExp(`https?://[^\\s"')<>]+/storage/v1/object/public/${OLD_BUCKET}/([\\w-]+\\.\\w+)`, 'g');

interface Use {
  table: string;
  id: string;
  column: string;
  text: string;
}

/** Each old file, with everywhere it is used. */
async function findOld(): Promise<Map<string, { name: string; uses: Use[] }>> {
  const files = new Map<string, { name: string; uses: Use[] }>();
  const ours = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/+$/, '');
  for (const { table, columns } of PLACES) {
    for (let from = 0; ; from += 500) {
      const { data, error } = await db().from(table).select(['id', ...columns].join(', ')).order('id').range(from, from + 499);
      if (error) {
        // A table or column that has not been added yet holds no files.
        if (!['42P01', '42703', 'PGRST205', 'PGRST204'].includes(error.code)) throw new Error(`Could not read ${table}: ${error.message}`);
        break;
      }
      for (const row of data as Record<string, string | null>[]) {
        for (const column of columns) {
          const text = row[column];
          if (typeof text !== 'string') continue;
          for (const address of new Set(text.match(OLD) ?? [])) {
            if (!address.startsWith(ours)) continue;
            const file = files.get(address) ?? { name: address.split('/').pop()!, uses: [] };
            file.uses.push({ table, id: String(row.id), column, text });
            files.set(address, file);
          }
        }
      }
      if (data.length < 500) break;
    }
  }
  return files;
}

export const countOldFiles = async (): Promise<number> => (await findOld()).size;

export type MoveResult = { done: true; left: number } | { done: false; left: number; address: string; error: string | null };

/** Copies one file to Cloudflare, checks its size, then points everything at the new copy. The old file is left where it is. */
export async function moveOneFile(skip: string[]): Promise<MoveResult> {
  const files = await findOld();
  const next = [...files].find(([address]) => !skip.includes(address));
  if (!next) return { done: true, left: files.size };
  const [address, { name, uses }] = next;
  const fail = (error: string): MoveResult => ({ done: false, left: files.size, address, error });
  try {
    const type = typeOf(name);
    if (!type) return fail(`${name} is not a kind of file we keep.`);
    const key = `${TYPES[type].folder}/${name}`;
    const source = await fetch(address, { cache: 'no-store' });
    if (!source.ok || !source.body) return fail(`${name} could not be read from Supabase.`);
    const length = Number(source.headers.get('content-length'));
    if (length > 0) await putFile(key, source.body, type, length);
    else {
      const bytes = await source.arrayBuffer();
      await putFile(key, bytes, type, bytes.byteLength);
    }
    const arrived = await sizeOf(key);
    if (!arrived || (length > 0 && arrived !== length)) return fail(`${name} did not arrive whole, so nothing was changed.`);

    for (const use of uses) {
      // Read again, so that an edit made in the last few seconds is not undone.
      const { data } = await db().from(use.table).select(`id, ${use.column}`).eq('id', use.id).maybeSingle();
      const now = data?.[use.column];
      if (typeof now !== 'string' || !now.includes(address)) continue;
      const { error } = await db().from(use.table).update({ [use.column]: now.split(address).join(`/files/${key}`) }).eq('id', use.id).eq(use.column, now);
      if (error) return fail(`${name} was copied, but a page still points to the old one: ${error.message}`);
    }
    revalidatePath('/', 'layout');
    return { done: false, left: files.size - 1, address, error: null };
  } catch (error) {
    console.error('[files] Not moved:', address, error);
    return fail(`${name} could not be moved.`);
  }
}
