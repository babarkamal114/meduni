import { hasR2, sign } from './r2';

/**
 * Files on Cloudflare are saved in the database as "/files/<folder>/<name>". Pictures open at that
 * address for anyone. Videos and PDFs do not: a page that has checked the reader may see them
 * swaps the address for one that works for a few hours.
 */
export const FOLDERS = { images: 'images', videos: 'videos', documents: 'documents' } as const;
export type Folder = keyof typeof FOLDERS;

const HOURS = 6;
const PRIVATE = /\/files\/((?:videos|documents)\/[\w-]+\.\w+)/g;

export const TYPES: Record<string, { ending: string; folder: Folder }> = {
  'application/pdf': { ending: 'pdf', folder: 'documents' },
  'image/jpeg': { ending: 'jpg', folder: 'images' },
  'image/png': { ending: 'png', folder: 'images' },
  'image/webp': { ending: 'webp', folder: 'images' },
  'image/gif': { ending: 'gif', folder: 'images' },
  'video/mp4': { ending: 'mp4', folder: 'videos' },
  'video/webm': { ending: 'webm', folder: 'videos' },
};

/** The type of file for a name's ending, or null for one we do not keep. */
export function typeOf(name: string): string | null {
  const ending = name.split('.').pop()?.toLowerCase().replace('jpeg', 'jpg');
  return Object.entries(TYPES).find(([, type]) => type.ending === ending)?.[0] ?? null;
}

export const isFileKey = (key: string): boolean => /^(images|videos|documents)\/[\w-]+\.\w+$/.test(key);

/** Only call this once you know the reader may see the file. Works on a single address or a whole text. */
export function openFiles<T extends string | null | undefined>(text: T): T {
  if (!text || !hasR2()) return text;
  return text.replace(PRIVATE, (_whole, key: string) => sign('GET', key, { lasts: HOURS * 3600 })) as T;
}
