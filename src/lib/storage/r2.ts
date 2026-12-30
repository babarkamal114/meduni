import { createHash, createHmac } from 'crypto';

/**
 * Files on Cloudflare R2, spoken to with signed web addresses, so no extra package is needed.
 * The bucket is private. Nothing in it can be opened without an address signed here.
 */
interface R2 {
  origin: string;
  host: string;
  bucket: string;
  id: string;
  secret: string;
}

function config(): R2 | null {
  const [endpoint, bucket, id, secret] = [process.env.R2_ENDPOINT, process.env.R2_BUCKET, process.env.R2_ACCESS_KEY_ID, process.env.R2_SECRET_ACCESS_KEY].map((value) => value?.trim());
  if (!endpoint || !bucket || !id || !secret) return null;
  try {
    // Cloudflare also shows this address with the bucket name on the end. Either will do.
    const { origin, host } = new URL(endpoint);
    return { origin, host, bucket, id, secret };
  } catch {
    return null;
  }
}

export const hasR2 = (): boolean => config() !== null;

const encode = (text: string): string => encodeURIComponent(text).replace(/[!'()*]/g, (letter) => `%${letter.charCodeAt(0).toString(16).toUpperCase()}`);
const hmac = (key: string | Buffer, text: string): Buffer => createHmac('sha256', key).update(text).digest();

interface SignOptions {
  /** Seconds the address works for. Seven days at most. */
  lasts?: number;
  query?: Record<string, string>;
  /** Headers whoever uses the address has to send exactly as given. */
  headers?: Record<string, string>;
}

/** An address that allows one kind of request on one file, for a limited time. */
export function sign(method: 'GET' | 'PUT' | 'POST' | 'DELETE' | 'HEAD', key: string, { lasts = 600, query = {}, headers = {} }: SignOptions = {}): string {
  const r2 = config();
  if (!r2) throw new Error('Cloudflare R2 is not set up.');
  const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, '');
  const day = stamp.slice(0, 8);
  const scope = `${day}/auto/s3/aws4_request`;
  const sent = Object.entries({ ...headers, host: r2.host })
    .map(([name, value]) => [name.toLowerCase(), value.trim()])
    .sort(([a], [b]) => (a < b ? -1 : 1));
  const signedHeaders = sent.map(([name]) => name).join(';');
  const search = Object.entries({
    ...query,
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${r2.id}/${scope}`,
    'X-Amz-Date': stamp,
    'X-Amz-Expires': String(lasts),
    'X-Amz-SignedHeaders': signedHeaders,
  })
    .map(([name, value]) => [encode(name), encode(value)])
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, value]) => `${name}=${value}`)
    .join('&');
  const path = `/${[r2.bucket, ...key.split('/')].map(encode).join('/')}`;
  const request = [method, path, search, ...sent.map(([name, value]) => `${name}:${value}`), '', signedHeaders, 'UNSIGNED-PAYLOAD'].join('\n');
  const toSign = ['AWS4-HMAC-SHA256', stamp, scope, createHash('sha256').update(request).digest('hex')].join('\n');
  const signingKey = ['auto', 's3', 'aws4_request'].reduce((from: Buffer, text) => hmac(from, text), hmac(`AWS4${r2.secret}`, day));
  return `${r2.origin}${path}?${search}&X-Amz-Signature=${hmac(signingKey, toSign).toString('hex')}`;
}

const tag = (xml: string, name: string): string | null => xml.match(new RegExp(`<${name}>([^<]*)</${name}>`))?.[1] ?? null;

/** What Cloudflare said was wrong, such as "NoSuchBucket". */
export class R2Error extends Error {
  constructor(
    readonly code: string,
    status: number
  ) {
    super(`Cloudflare R2 answered ${status} ${code}`);
  }
}

async function read(response: Response): Promise<string> {
  const text = await response.text();
  // Finishing a large upload can answer 200 and still carry an error.
  if (!response.ok || /<Error>/.test(text)) throw new R2Error(tag(text, 'Code') ?? 'Unknown', response.status);
  return text;
}

/** Starts an upload that arrives in parts. */
export async function startParts(key: string, type: string): Promise<string> {
  const headers = { 'content-type': type };
  const xml = await read(await fetch(sign('POST', key, { query: { uploads: '' }, headers }), { method: 'POST', headers, cache: 'no-store' }));
  const id = tag(xml, 'UploadId');
  if (!id) throw new R2Error('NoUploadId', 200);
  return id;
}

/** Joins the parts together. Reads back what arrived instead of trusting the browser's list. */
export async function finishParts(key: string, uploadId: string, expected: number): Promise<void> {
  const listed = await read(await fetch(sign('GET', key, { query: { uploadId, 'max-parts': '1000' } }), { cache: 'no-store' }));
  const parts = [...listed.matchAll(/<Part>([\s\S]*?)<\/Part>/g)].map(([, part]) => ({ number: Number(tag(part, 'PartNumber')), etag: tag(part, 'ETag') ?? '' })).sort((a, b) => a.number - b.number);
  if (parts.length !== expected) throw new R2Error('MissingParts', 200);
  const body = `<CompleteMultipartUpload>${parts.map((part) => `<Part><PartNumber>${part.number}</PartNumber><ETag>${part.etag}</ETag></Part>`).join('')}</CompleteMultipartUpload>`;
  await read(await fetch(sign('POST', key, { query: { uploadId } }), { method: 'POST', body, cache: 'no-store' }));
}

export async function dropParts(key: string, uploadId: string): Promise<void> {
  await fetch(sign('DELETE', key, { query: { uploadId } }), { method: 'DELETE', cache: 'no-store' });
}

export async function putFile(key: string, body: BodyInit, type: string, length: number): Promise<void> {
  const headers = { 'content-type': type, 'content-length': String(length) };
  await read(await fetch(sign('PUT', key, { lasts: 3600, headers: { 'content-type': type } }), { method: 'PUT', body, headers, cache: 'no-store', duplex: 'half' } as RequestInit));
}

/** How big a file is, or null when it is not there. */
export async function sizeOf(key: string): Promise<number | null> {
  const response = await fetch(sign('HEAD', key), { method: 'HEAD', cache: 'no-store' });
  if (response.status === 404) return null;
  if (!response.ok) throw new R2Error('Head', response.status);
  return Number(response.headers.get('content-length'));
}

export async function deleteFile(key: string): Promise<void> {
  await read(await fetch(sign('DELETE', key), { method: 'DELETE', cache: 'no-store' }));
}
