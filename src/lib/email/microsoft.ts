import type { Outgoing, SendResult } from './types';

/** Sends through a Microsoft 365 mailbox with the Graph API. Needs the Mail.Send application permission. */
const env = (name: string): string => process.env[name]?.trim() ?? '';

export const hasMicrosoft = (): boolean => ['MICROSOFT_TENANT_ID', 'MICROSOFT_CLIENT_ID', 'MICROSOFT_CLIENT_SECRET', 'MICROSOFT_SENDER'].every((name) => env(name));

let saved: { token: string; until: number; for: string } | null = null;

/** What went wrong, in words an admin can act on. */
function explain(status: number, code: string, message: string): string {
  if (/AADSTS7000215|AADSTS7000222/.test(message)) return 'Microsoft says the client secret is wrong or has expired. Use the secret’s Value, not its ID.';
  if (/AADSTS700016/.test(message)) return 'Microsoft cannot find the app. Check MICROSOFT_CLIENT_ID, and that it belongs to this tenant.';
  if (/AADSTS90002|AADSTS900023/.test(message)) return 'Microsoft cannot find the tenant. Check MICROSOFT_TENANT_ID.';
  if (status === 403) return 'Microsoft refused. Give the app the Mail.Send application permission with admin consent, or allow it to use this mailbox.';
  if (status === 404) return 'Microsoft cannot find the mailbox in MICROSOFT_SENDER. It has to be a real mailbox with a licence, or a shared mailbox.';
  return `Microsoft answered ${status}${code ? ` (${code})` : ''}: ${message.slice(0, 200)}`;
}

async function getToken(isFresh = false): Promise<string> {
  const who = `${env('MICROSOFT_TENANT_ID')}/${env('MICROSOFT_CLIENT_ID')}/${env('MICROSOFT_CLIENT_SECRET')}`;
  if (!isFresh && saved?.for === who && Date.now() < saved.until) return saved.token;
  const response = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(env('MICROSOFT_TENANT_ID'))}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env('MICROSOFT_CLIENT_ID'),
      client_secret: env('MICROSOFT_CLIENT_SECRET'),
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.access_token) throw new Error(explain(response.status, body.error ?? '', body.error_description ?? 'No token'));
  saved = { token: body.access_token, until: Date.now() + (Number(body.expires_in ?? 3600) - 300) * 1000, for: who };
  return body.access_token;
}

export async function sendWithMicrosoft(mail: Outgoing): Promise<SendResult> {
  const payload = JSON.stringify({
    message: {
      subject: mail.subject,
      body: { contentType: 'HTML', content: mail.html },
      toRecipients: [{ emailAddress: { address: mail.to } }],
      ...(mail.replyTo && { replyTo: [{ emailAddress: { address: mail.replyTo } }] }),
      ...(mail.attachments?.length && {
        attachments: mail.attachments.map((file) => ({ '@odata.type': '#microsoft.graph.fileAttachment', name: file.name, contentType: file.type, contentBytes: file.content.toString('base64') })),
      }),
    },
    // Codes and password links are not kept in the mailbox.
    saveToSentItems: !mail.isSecret,
  });
  const post = async (token: string): Promise<Response> =>
    fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env('MICROSOFT_SENDER'))}/sendMail`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: payload,
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
  try {
    let response = await post(await getToken());
    if (response.status === 401) response = await post(await getToken(true));
    if (response.status === 429 || response.status === 503) {
      const wait = Math.min(Number(response.headers.get('retry-after')) || 2, 8);
      await new Promise((resolve) => setTimeout(resolve, wait * 1000));
      response = await post(await getToken());
    }
    if (response.ok) return { ok: true, provider: 'microsoft' };
    const body = await response.json().catch(() => ({}));
    return { ok: false, provider: 'microsoft', error: explain(response.status, body.error?.code ?? '', body.error?.message ?? '') };
  } catch (error) {
    // After a timeout Microsoft may still have sent it, so nothing else may send it again.
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    return { ok: false, provider: 'microsoft', error: isTimeout ? 'Microsoft took too long to answer.' : error instanceof Error ? error.message : 'Microsoft could not be reached.', mayHaveSent: isTimeout };
  }
}
