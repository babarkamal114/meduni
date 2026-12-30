import '@astryxdesign/core/astryx.css';
import '@/themes/meduni/meduni.css';
import '@fontsource-variable/mona-sans/wdth.css';
import '@/app/(marketing)/marketing.css';
import '@/app/learner.css';
import type { Metadata } from 'next';
import { Assistant } from '@/components/chatbot/assistant';
import { ConfirmEmail } from '@/components/dashboard/confirm-email';
import { DashboardShell } from '@/components/layout/dashboard-shell';
import { MarketingTheme } from '@/components/marketing/marketing-theme';
import { requireUser } from '@/lib/auth/requireUser';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: '%s | MedUni' },
  robots: { index: false },
};

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>): Promise<React.ReactElement> {
  const user = await requireUser();
  return (
    <MarketingTheme>
      <DashboardShell user={user}>
        {user.email_verified_at ? null : <ConfirmEmail email={user.email} />}
        {children}
      </DashboardShell>
      <div className="app-chat">
        <Assistant />
      </div>
    </MarketingTheme>
  );
}
