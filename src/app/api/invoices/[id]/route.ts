import { getUser } from '@/lib/auth/getUser';
import { formatInvoiceNumber } from '@/lib/orders/format';
import { getInvoice } from '@/lib/orders/invoices';
import { refuseFor, secondsToWait } from '@/lib/security/rate-limit';
import { invoicePdf } from '@/lib/pdf/invoice-document';

/** An invoice as a PDF, for the person who paid it or an admin. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const [{ id }, user] = await Promise.all([params, getUser()]);
  if (!user) return new Response('Sign in to download your invoice.', { status: 401 });
  const wait = await secondsToWait('pdf', user.id);
  if (wait) return refuseFor(wait);
  const invoice = await getInvoice('id', id);
  if (!invoice || (invoice.userId !== user.id && user.role !== 'admin')) return new Response('Not found', { status: 404 });
  return new Response(new Uint8Array(await invoicePdf(invoice)), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="MedUni-invoice-${formatInvoiceNumber(invoice.number)}.pdf"`, 'Cache-Control': 'private, no-store' },
  });
}
