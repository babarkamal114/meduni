import type { Attendee } from '@/lib/data/admin';
import { ukDateTime } from '@/lib/utils/uk-time';

/** Quotes a value, and stops a spreadsheet from running it as a formula. */
const cell = (value: string): string => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

/** A list of buyers as a spreadsheet file. */
export function buyersCsv(people: Attendee[], filename: string, [number, date]: [string, string]): Response {
  const rows = people.map((person) => [person.name, person.email, person.orderId, ukDateTime(person.bookedAt), person.paymentId ? 'Paid' : 'Free', person.paymentId ?? '']);
  const csv = [['Name', 'Email', number, date, 'Type', 'Stripe payment'], ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
  return new Response(`\uFEFF${csv}`, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}.csv"`, 'Cache-Control': 'private, no-store' },
  });
}
