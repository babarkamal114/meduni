import type { Metadata } from 'next';
import { PageHead } from '@/components/dashboard/page-head';
import { SettingsForm } from '@/components/dashboard/settings-form';
import { requireUser } from '@/lib/auth/requireUser';
import { getEmailPreferences } from '@/lib/data/email-preferences';

export const metadata: Metadata = { title: 'Settings' };

export default async function DashboardSettingsPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const emailPreferences = await getEmailPreferences(user.id);
  return (
    <div className="app-page">
      <PageHead title="Settings" />
      <SettingsForm user={{ full_name: user.full_name, email: user.email }} emailPreferences={emailPreferences} />
    </div>
  );
}
