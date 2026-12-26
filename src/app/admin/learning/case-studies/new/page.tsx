import type { Metadata } from 'next';
import { CaseForm } from '@/components/admin/case-form';
import { PageHead } from '@/components/dashboard/page-head';
import { requireAdmin } from '@/lib/auth/requireAdmin';

export const metadata: Metadata = { title: 'New case study' };

export default async function NewCasePage(): Promise<React.ReactElement> {
  await requireAdmin();
  return (
    <div className="app-page">
      <PageHead title="New case study" back={{ href: '/admin/learning/case-studies', label: 'Case studies' }} />
      <CaseForm />
    </div>
  );
}
