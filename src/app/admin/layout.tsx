import '@astryxdesign/core/astryx.css';
import '@/themes/meduni/meduni.css';
import '@fontsource-variable/mona-sans/wdth.css';
import '@/app/(marketing)/marketing.css';
import '@/app/learner.css';
import '@/app/admin.css';
import type { Metadata } from 'next';
import { AdminShell } from '@/components/admin/admin-shell';
import { MarketingTheme } from '@/components/marketing/marketing-theme';
import { requireAdmin } from '@/lib/auth/requireAdmin';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s | MedUni admin' },
  robots: { index: false },
};

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>): Promise<React.ReactElement> {
  await requireAdmin();
  return (
    <MarketingTheme>
      <AdminShell>{children}</AdminShell>
    </MarketingTheme>
  );
}
