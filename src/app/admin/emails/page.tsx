import type { Metadata } from 'next';
import Link from 'next/link';
import { SendTest } from '@/components/admin/send-test';
import { PageHead } from '@/components/dashboard/page-head';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { SAMPLES, type Sample } from '@/lib/email/catalogue';
import { hasMicrosoft } from '@/lib/email/microsoft';
import { renderEmail } from '@/lib/email/render';
import { hasResend } from '@/lib/email/resend';
import { createAdminClient } from '@/lib/supabase/admin';
import { ukDateTime } from '@/lib/utils/uk-time';

export const metadata: Metadata = { title: 'Emails' };

interface LogRow {
  id: string;
  kind: string;
  recipient: string;
  status: 'sending' | 'sent' | 'failed';
  provider: string | null;
  error: string | null;
  created_at: string;
}

const GROUPS: Sample['group'][] = ['Account', 'Tickets', 'Learning', 'Messages'];
const nameOf = (kind: string): string => (kind.startsWith('test: ') ? `Test: ${nameOf(kind.slice(6))}` : (SAMPLES.find((sample) => sample.id === kind)?.name ?? kind));

function service(): string {
  if (hasMicrosoft()) return `Sent with Microsoft from ${process.env.MICROSOFT_SENDER?.trim()}.${hasResend() ? ' Resend sends the news, and steps in if Microsoft fails.' : ''}`;
  return hasResend() ? 'Sent with Resend. Add the Microsoft keys to send from your own mailbox.' : 'No email service is set up, so nothing is being sent. Add the Microsoft keys to your server.';
}

export default async function AdminEmailsPage({ searchParams }: { searchParams: Promise<{ show?: string; only?: string }> }): Promise<React.ReactElement> {
  await requireAdmin();
  const { show, only } = await searchParams;
  const current = SAMPLES.find((sample) => sample.id === show) ?? SAMPLES[0];
  const query = (createAdminClient() as any).from('email_log').select('*').order('created_at', { ascending: false }).limit(50);
  const [{ subject, html }, log] = await Promise.all([renderEmail(current.make()), only === 'failed' ? query.eq('status', 'failed') : query]);
  const rows = (log.data ?? []) as LogRow[];
  return (
    <div className="app-page">
      <PageHead title="Emails" text={service()} />
      {log.error ? (
        <p role="alert" className="app-notice is-error">
          The email log is missing, so reminders are off and invoices are not being made. Run the migration 20261227120000_emails_and_invoices.sql in Supabase.
        </p>
      ) : null}
      <div className="adm-emails">
        <nav aria-label="Emails">
          {GROUPS.map((group) => (
            <div key={group}>
              <h2>{group}</h2>
              <ul>
                {SAMPLES.filter((sample) => sample.group === group).map((sample) => (
                  <li key={sample.id}>
                    <Link href={`/admin/emails?show=${sample.id}`} scroll={false} aria-current={sample === current ? 'true' : undefined}>
                      {sample.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <section aria-label="Preview">
          <div className="adm-email-head">
            <div>
              <h2>{subject}</h2>
              <p>
                Goes out when: {current.when.charAt(0).toLowerCase() + current.when.slice(1)}.{current.attached ? ` Attached: ${current.attached.charAt(0).toLowerCase() + current.attached.slice(1)}.` : ''}
              </p>
            </div>
            <SendTest key={current.id} id={current.id} />
          </div>
          <iframe title={`Preview of ${current.name}`} srcDoc={html} sandbox="" />
        </section>
      </div>
      <section>
        <div className="adm-email-log">
          <h2 className="app-subhead">Last 50 emails</h2>
          <nav className="adm-links" aria-label="Filter the log">
            <Link href={`/admin/emails?show=${current.id}`} scroll={false} aria-current={only === 'failed' ? undefined : 'true'}>
              All
            </Link>
            <Link href={`/admin/emails?show=${current.id}&only=failed`} scroll={false} aria-current={only === 'failed' ? 'true' : undefined}>
              Not sent
            </Link>
          </nav>
        </div>
        {rows.length === 0 ? (
          <p className="app-quiet">{only === 'failed' ? 'Nothing has failed.' : 'Nothing has been sent yet.'} News sent with Resend is not listed here.</p>
        ) : (
          <div className="adm-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">To</th>
                  <th scope="col">When</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{nameOf(row.kind)}</td>
                    <td>{row.recipient}</td>
                    <td>{ukDateTime(row.created_at)}</td>
                    <td className={row.status === 'failed' ? 'is-failed' : undefined}>
                      {row.status === 'sent' ? `Sent${row.provider ? ` with ${row.provider === 'microsoft' ? 'Microsoft' : 'Resend'}` : ''}` : row.status === 'failed' ? 'Not sent' : 'Sending'}
                      {row.error ? <small>{row.error}</small> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
