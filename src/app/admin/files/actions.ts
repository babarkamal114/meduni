'use server';

import { randomUUID } from 'crypto';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { isFileKey, TYPES } from '@/lib/storage/files';
import { countOldFiles, moveOneFile, OLD_BUCKET, type MoveResult } from '@/lib/storage/move';
import { deleteFile, dropParts, finishParts, hasR2, R2Error, sign, sizeOf, startParts } from '@/lib/storage/r2';
import { createAdminClient } from '@/lib/supabase/admin';

const MB = 1024 * 1024;
/** Big enough to be quick, small enough that sending one again is no great loss. */
const PART = 32 * MB;
const UPLOAD_LASTS = 12 * 3600;

const LIMITS = {
  cloudflare: { images: 10, documents: 100, videos: 5 * 1024 },
  supabase: { images: 10, documents: 50, videos: 1000 },
};

export type UploadTicket =
  | { store: 'supabase'; bucket: string; path: string; token: string; url: string }
  | { store: 'whole'; key: string; address: string; url: string }
  | { store: 'parts'; key: string; uploadId: string; partSize: number; addresses: string[]; url: string }
  | { error: string };

function explain(error: unknown): string {
  console.error('[files]', error);
  const code = error instanceof R2Error ? error.code : '';
  if (code === 'NoSuchBucket') return 'Cloudflare has no bucket with that name. Check R2_BUCKET. If the bucket is in the EU, R2_ENDPOINT needs “.eu.” in it.';
  if (code === 'InvalidAccessKeyId' || code === 'Unauthorized') return 'Cloudflare does not know that key. Check R2_ACCESS_KEY_ID.';
  if (code === 'SignatureDoesNotMatch') return 'The secret is wrong. Check R2_SECRET_ACCESS_KEY for a missing letter or a space.';
  if (code === 'AccessDenied') return 'The key works, but may not use this bucket. It needs Object Read & Write on it.';
  if (error instanceof R2Error) return `Cloudflare refused: ${code}.`;
  return 'Cloudflare could not be reached. Check R2_ENDPOINT and your connection.';
}

/** Gives the browser one-time addresses to send a file straight to storage, without it passing through the site. */
export async function createUpload(type: string, size: number): Promise<UploadTicket> {
  await requireAdmin();
  const kind = Object.hasOwn(TYPES, type) ? TYPES[type] : null;
  if (!kind) return { error: 'Use a PDF, a JPG, PNG, WebP or GIF picture, or an MP4 or WebM video.' };
  if (!(size > 0)) return { error: 'That file is empty.' };
  const limit = LIMITS[hasR2() ? 'cloudflare' : 'supabase'][kind.folder];
  if (size > limit * MB) return { error: `That file is too big. The limit is ${limit >= 1024 ? `${limit / 1024} GB` : `${limit} MB`}.` };
  const name = `${randomUUID()}.${kind.ending}`;

  if (hasR2()) {
    const key = `${kind.folder}/${name}`;
    const url = `/files/${key}`;
    if (size <= PART) return { store: 'whole', key, url, address: sign('PUT', key, { lasts: UPLOAD_LASTS, headers: { 'content-type': type } }) };
    try {
      const uploadId = await startParts(key, type);
      const addresses = Array.from({ length: Math.ceil(size / PART) }, (_, index) => sign('PUT', key, { lasts: UPLOAD_LASTS, query: { partNumber: String(index + 1), uploadId } }));
      return { store: 'parts', key, uploadId, partSize: PART, addresses, url };
    } catch (error) {
      return { error: explain(error) };
    }
  }

  const { storage } = createAdminClient();
  let signed = await storage.from(OLD_BUCKET).createSignedUploadUrl(name);
  if (signed.error) {
    // First upload on this project: the folder does not exist yet.
    await storage.createBucket(OLD_BUCKET, { public: true });
    signed = await storage.from(OLD_BUCKET).createSignedUploadUrl(name);
  }
  if (signed.error || !signed.data) return { error: 'Supabase storage is not ready. Paste a link instead, or check Storage in Supabase.' };
  return { store: 'supabase', bucket: OLD_BUCKET, path: name, token: signed.data.token, url: storage.from(OLD_BUCKET).getPublicUrl(name).data.publicUrl };
}

/** Joins the parts of a large upload. */
export async function finishUpload(key: string, uploadId: string, parts: number): Promise<{ error: string | null }> {
  await requireAdmin();
  if (!isFileKey(key)) return { error: 'That is not one of our files.' };
  try {
    await finishParts(key, uploadId, parts);
    return { error: null };
  } catch (error) {
    if (error instanceof R2Error && error.code === 'MissingParts') return { error: 'Part of the file did not arrive. Upload it again.' };
    return { error: explain(error) };
  }
}

/** Throws away the parts of an upload that was stopped, so they do not take up space. */
export async function cancelUpload(key: string, uploadId: string): Promise<void> {
  await requireAdmin();
  if (isFileKey(key)) await dropParts(key, uploadId).catch((error: unknown) => console.error('[files] Parts were left behind:', error));
}

/** The first half of the connection test: an address for the browser to send a tiny file to. */
export async function startStorageTest(): Promise<{ key: string; address: string } | { error: string }> {
  await requireAdmin();
  if (!hasR2()) return { error: 'The four R2 keys are not all set on this server. Add them, then restart it.' };
  const key = `images/test-${randomUUID()}.png`;
  try {
    // Removing a file that is not there changes nothing, but proves the address, the bucket, the keys and that they may write.
    await deleteFile(key);
    return { key, address: sign('PUT', key, { headers: { 'content-type': 'image/png' } }) };
  } catch (error) {
    return { error: explain(error) };
  }
}

/** The second half: checks that the file arrived, then removes it. */
export async function endStorageTest(key: string): Promise<{ error: string | null }> {
  await requireAdmin();
  if (!isFileKey(key) || !key.startsWith('images/test-')) return { error: 'That is not a test file.' };
  try {
    const size = await sizeOf(key);
    if (size === null) return { error: 'The test file did not arrive.' };
    await deleteFile(key);
    return { error: null };
  } catch (error) {
    return { error: explain(error) };
  }
}

export async function moveNextFile(skip: string[]): Promise<MoveResult> {
  await requireAdmin();
  if (!hasR2()) return { done: true, left: await countOldFiles() };
  return moveOneFile(skip.slice(0, 1000));
}
