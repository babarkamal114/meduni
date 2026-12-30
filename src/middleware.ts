import { addressIn } from '@/lib/security/address';
import { LIMITS } from '@/lib/security/limits';
import { countInMemory } from '@/lib/security/memory-counter';
import { createServerClient } from '@/lib/supabase/middleware';
import { NextResponse, type NextRequest } from 'next/server';

const NEEDS_ACCOUNT = /^\/(dashboard|admin)(\/|$)/;

/** Stripe and the reminder timer prove who they are, and must never be turned away. */
const TRUSTED = /^\/api\/(webhooks|cron)\//;

/** Slows down one address that asks for far more than a person would. */
function brake(request: NextRequest): NextResponse | null {
  const { pathname } = request.nextUrl;
  if (TRUSTED.test(pathname)) return null;
  const kind = pathname.startsWith('/api/') ? 'api' : 'pages';
  const wait = countInMemory(`${kind}:${addressIn(request.headers)}`, LIMITS[kind].most, LIMITS[kind].seconds);
  return wait ? new NextResponse('Too many requests. Wait a minute, then reload the page.', { status: 429, headers: { 'Retry-After': String(wait), 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } }) : null;
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const stopped = brake(request);
  if (stopped) return stopped;
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return NextResponse.next({ request: { headers: request.headers } });
  }

  const { pathname, search } = request.nextUrl;
  // Most visitors, and every search engine, have no sign-in cookie. Asking Supabase about them only slows the page down.
  const mayBeSignedIn = request.cookies.getAll().some((cookie) => cookie.name.startsWith('sb-'));
  if (!mayBeSignedIn && !NEEDS_ACCOUNT.test(pathname)) return NextResponse.next({ request: { headers: request.headers } });

  const { supabase, response } = await createServerClient(request);
  const { data } = await supabase.auth.getUser();

  if (!data.user && NEEDS_ACCOUNT.test(pathname)) {
    const url = new URL('/sign-in', request.url);
    url.searchParams.set('redirect', `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|glb|woff2|txt|xml|webmanifest)$).*)',
  ],
};

