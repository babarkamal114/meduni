import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth/getUser';
import { getWebinar, listAttendees } from '@/lib/data/admin';
import { ukDateTime } from '@/lib/utils/uk-time';

/** Quotes a value, and stops a spreadsheet from running it as a formula. */
const cell = (value: string): string => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<NextResponse> {
  if ((await getUser())?.role !== 'admin') return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { id } = await params;
  const webinar = await getWebinar(id);
  if (!webinar) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const rows = (await listAttendees(id)).map((person) => [person.name, person.email, person.orderId, ukDateTime(person.bookedAt), person.paymentId ? 'Paid' : 'Free', person.paymentId ?? '']);
  const csv = [['Name', 'Email', 'Ticket', 'Booked', 'Type', 'Stripe payment'], ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
  return new NextResponse(`\uFEFF${csv}`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${webinar.slug}-attendees.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
