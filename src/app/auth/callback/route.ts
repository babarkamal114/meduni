import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { approveSession } from '@/lib/auth/approved-session';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { createServerClient } from '@/lib/supabase/server';

/** Finishes email links from Supabase (password reset) and starts the session. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const params = request.nextUrl.searchParams;
  const next = safeRedirectPath(params.get('next')) ?? '/dashboard';
  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const type = params.get('type') as EmailOtpType | null;

  const supabase = await createServerClient();
  const { data, error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await supabase.auth.verifyOtp({ type, token_hash: tokenHash })
      : { data: { session: null }, error: new Error('No code in link') };

  if (error) {
    return NextResponse.redirect(new URL('/reset-password?error=expired', request.url));
  }
  // The link came by email, so it does the same job as a code.
  await approveSession(data.session);
  return NextResponse.redirect(new URL(next, request.url));
}
