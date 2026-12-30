import { cancelUpload, createUpload, finishUpload } from '@/app/admin/files/actions';

type Progress = (percent: number) => void;
type Outcome = { url: string } | { error: string };

const TRIES = 4;
const AT_ONCE = 3;
const stopped = (): DOMException => new DOMException('Stopped', 'AbortError');
const wait = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => (clearTimeout(timer), reject(stopped())), { once: true });
  });

/** XMLHttpRequest, because fetch cannot report how much of an upload has been sent. */
export function put(address: string, body: Blob | FormData, headers: Record<string, string>, onSent: (bytes: number) => void, signal?: AbortSignal): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(stopped());
    const request = new XMLHttpRequest();
    const stop = (): void => request.abort();
    request.open('PUT', address);
    Object.entries(headers).forEach(([name, value]) => request.setRequestHeader(name, value));
    request.upload.onprogress = (event) => onSent(event.loaded);
    request.onload = () => resolve({ status: request.status, text: request.responseText });
    request.onerror = () => reject(new Error('network'));
    request.onabort = () => reject(stopped());
    request.onloadend = () => signal?.removeEventListener('abort', stop);
    signal?.addEventListener('abort', stop);
    request.send(body);
  });
}

/** Sends one piece, and tries again if the connection drops. */
async function send(address: string, body: Blob, headers: Record<string, string>, onSent: (bytes: number) => void, signal?: AbortSignal): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const { status } = await put(address, body, headers, onSent, signal);
      if (status < 300) return;
      if (status < 500 && status !== 408 && status !== 429) throw new Error(`refused ${status}`);
      throw new Error('network');
    } catch (error) {
      onSent(0);
      if (attempt >= TRIES || !(error instanceof Error) || error.message !== 'network') throw error;
      await wait(1000 * 2 ** (attempt - 1), signal);
    }
  }
}

const NO_ANSWER = 'The upload did not get through. Check your connection. If it keeps happening, go to Settings and test the Cloudflare connection.';

/** Sends a file straight to storage and gives back its address. */
export async function uploadFile(file: File, onProgress?: Progress, signal?: AbortSignal): Promise<Outcome> {
  let parts: { key: string; uploadId: string } | null = null;
  try {
    const ticket = await createUpload(file.type, file.size);
    if ('error' in ticket) return ticket;
    const show = (bytes: number): void => onProgress?.(Math.min(99, Math.floor((bytes / file.size) * 100)));

    if (ticket.store === 'whole') {
      await send(ticket.address, file, { 'Content-Type': file.type }, show, signal);
      return { url: ticket.url };
    }

    if (ticket.store === 'parts') {
      parts = ticket;
      const { addresses, partSize } = ticket;
      const sent = addresses.map(() => 0);
      let next = 0;
      // The first failure stops the rest, so nothing carries on in the background.
      const halt = new AbortController();
      signal?.addEventListener('abort', () => halt.abort());
      const worker = async (): Promise<void> => {
        while (next < addresses.length) {
          const index = next++;
          await send(addresses[index], file.slice(index * partSize, (index + 1) * partSize), {}, (bytes) => {
            sent[index] = bytes;
            show(sent.reduce((sum, value) => sum + value, 0));
          }, halt.signal);
        }
      };
      let first: unknown = null;
      await Promise.all(
        Array.from({ length: AT_ONCE }, () =>
          worker().catch((error: unknown) => {
            first ??= error;
            halt.abort();
          })
        )
      );
      if (first) throw first;
      const { error } = await finishUpload(ticket.key, ticket.uploadId, addresses.length);
      if (error) {
        await cancelUpload(ticket.key, ticket.uploadId);
        return { error };
      }
      return { url: ticket.url };
    }

    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file);
    const { status, text } = await put(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${ticket.bucket}/${ticket.path}?token=${encodeURIComponent(ticket.token)}`,
      body,
      { apikey: key, Authorization: `Bearer ${key}`, 'x-upsert': 'false' },
      show,
      signal
    );
    if (status < 300) return { url: ticket.url };
    if (status === 413 || /maximum allowed size|too large/i.test(text)) {
      return { error: 'Supabase refused this file because it is over your project’s upload limit (50 MB on the free plan). Set up Cloudflare R2, or paste a video link instead.' };
    }
    return { error: 'The upload failed. Try again, or paste a link instead.' };
  } catch (error) {
    if (parts) void cancelUpload(parts.key, parts.uploadId).catch(() => undefined);
    if (error instanceof DOMException && error.name === 'AbortError') return { error: 'Upload stopped.' };
    return { error: NO_ANSWER };
  }
}
