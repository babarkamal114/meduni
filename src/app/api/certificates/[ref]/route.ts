import { NextResponse } from 'next/server';
import { renderToBuffer } from '@react-pdf/renderer';
import { getOrCreateShareLink } from '@/app/dashboard/learning/actions';
import { getUser } from '@/lib/auth/getUser';
import { canPrintName } from '@/lib/certificate/design';
import { getCertificateData } from '@/lib/data/learning';
import { sayWait, secondsToWait } from '@/lib/security/rate-limit';
import { titleToSlug } from '@/lib/utils/slug';
import { CertificateDocument } from '@/lib/pdf/certificate-document';

export const dynamic = 'force-dynamic';

const refuse = (error: string, status: number): NextResponse => NextResponse.json({ error }, { status });

/** The signed-in learner's own certificate as a PDF. */
export async function GET(_request: Request, { params }: { params: Promise<{ ref: string }> }): Promise<NextResponse> {
  const [{ ref }, user] = await Promise.all([params, getUser()]);
  if (!user?.id) return refuse('Sign in to download your certificate.', 401);
  const wait = await secondsToWait('pdf', user.id);
  if (wait) return refuse(`Too many downloads. Wait ${sayWait(wait)}, then try again.`, 429);
  const data = await getCertificateData(user.id, ref);
  if (!data) return refuse('You have not earned this certificate yet.', 404);
  if (!data.hasName || !canPrintName(data.userName)) return refuse('Add your name in English letters in Settings first.', 409);
  try {
    const { url } = await getOrCreateShareLink(ref);
    const file = await renderToBuffer(CertificateDocument({ data, shareUrl: url }) as Parameters<typeof renderToBuffer>[0]);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="meduni-certificate-${titleToSlug(data.title) || data.kind}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (error) {
    console.error('Certificate PDF render error', error);
    return refuse('The PDF could not be made.', 500);
  }
}
