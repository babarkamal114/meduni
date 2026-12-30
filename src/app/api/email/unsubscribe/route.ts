import { NextRequest, NextResponse } from 'next/server';
import { verifyUnsubscribeToken } from '@/lib/email/unsubscribe';
import { setMarketingOptOut } from '@/lib/data/email-preferences';
import { siteConfig } from '@/config/site';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const uid = request.nextUrl.searchParams.get('uid');
  const token = request.nextUrl.searchParams.get('token');

  if (!uid || !token || !verifyUnsubscribeToken(uid, token)) {
    return new NextResponse(buildHtmlPage('That link is not right', 'This unsubscribe link is invalid or expired.'), {
      status: 400,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const { error } = await setMarketingOptOut(uid);

  if (error) {
    console.error('[unsubscribe] Failed:', error);
    return new NextResponse(
      buildHtmlPage('Something went wrong', 'We couldn\'t process your request. Please try again later.'),
      { status: 500, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
    );
  }

  return new NextResponse(
    buildHtmlPage(
      'Unsubscribed',
      'You have been taken off our news emails. You can turn them back on in Settings.',
    ),
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

/** The unsubscribe button that Gmail and Outlook add themselves. */
export async function POST(request: NextRequest): Promise<NextResponse> {
  return GET(request);
}

function buildHtmlPage(title: string, message: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} — ${siteConfig.name}</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #eef4f3; color: #0c2b2c; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .card { background: white; padding: 40px 32px; max-width: 440px; text-align: center; border: 1px solid #b9cbc9; }
    h1 { margin: 0 0 12px; font-size: 28px; font-weight: 300; color: #0c2b2c; }
    p { margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #48605f; }
    a { display: inline-block; padding: 12px 24px; background: #0b7a71; color: white; text-decoration: none; border-radius: 99px; font-size: 14px; font-weight: 500; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="${siteConfig.url}">Back to ${siteConfig.name}</a>
  </div>
</body>
</html>`;
}
