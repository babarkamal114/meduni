import type { Metadata } from 'next';
import { MaterialForm } from '@/components/admin/material-form';
import { PageHead } from '@/components/dashboard/page-head';
import { requireAdmin } from '@/lib/auth/requireAdmin';

export const metadata: Metadata = { title: 'New weekly material' };

export default async function NewMaterialPage(): Promise<React.ReactElement> {
  await requireAdmin();
  return (
    <div className="app-page">
      <PageHead title="New weekly material" back={{ href: '/admin/content', label: 'Weekly materials' }} />
      <MaterialForm />
    </div>
  );
}
