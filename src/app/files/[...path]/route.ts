import { getUser } from '@/lib/auth/getUser';
import { hasR2, sign } from '@/lib/storage/r2';
import { isFileKey, typeOf } from '@/lib/storage/files';

const missing = (): Response => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });

/** Pictures for everyone. Videos and PDFs only for an admin checking their work: learners get them through the lesson. */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const key = (await params).path.join('/');
  if (!hasR2() || !isFileKey(key)) return missing();

  if (!key.startsWith('images/')) {
    if ((await getUser())?.role !== 'admin') return missing();
    return new Response(null, { status: 302, headers: { Location: sign('GET', key, { lasts: 6 * 3600 }), 'Cache-Control': 'private, no-store' } });
  }

  const found = await fetch(sign('GET', key), { cache: 'no-store' });
  if (!found.ok || !found.body) {
    if (found.status !== 404) console.error('[files] Cloudflare answered', found.status, 'for', key);
    return found.status === 404 ? missing() : new Response('Try again', { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
  const length = found.headers.get('content-length');
  return new Response(found.body, {
    // Every upload has a new name, so a picture never changes at its address.
    headers: { 'Content-Type': typeOf(key) ?? 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable', 'Content-Security-Policy': "default-src 'none'; sandbox", ...(length && { 'Content-Length': length }) },
  });
}
