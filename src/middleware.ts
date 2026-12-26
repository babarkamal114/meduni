import { createServerClient } from '@/lib/supabase/middleware';
import { NextResponse, type NextRequest } from 'next/server';

const NEEDS_ACCOUNT = /^\/(dashboard|admin)(\/|$)/;

export async function middleware(request: NextRequest): Promise<NextResponse> {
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

