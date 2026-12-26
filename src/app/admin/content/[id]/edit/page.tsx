import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MaterialForm } from '@/components/admin/material-form';
import { ItemMenu } from '@/components/admin/item-menu';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { scoreWarning } from '@/lib/admin/warnings';
import { countEmailRecipients, getAnnouncedAt, listMaterials } from '@/lib/data/admin';
import { getContentById } from '@/lib/data/learning';

export const metadata: Metadata = { title: 'Edit material' };

export default async function EditMaterialPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const summary = (await listMaterials()).find((entry) => entry.id === id);
  const item = summary ? await getContentById(id) : null;
  if (!summary || !item) notFound();
  const shared = { kind: 'material' as const, id, title: item.title, isDraft: summary.isDraft, viewHref: `/dashboard/learning/content/${id}` };
  const [announcedAt, emailCount] = await Promise.all([getAnnouncedAt(id, shared.viewHref), countEmailRecipients()]);
  return (
    <div className="app-page">
      <PageHead title={item.title} back={{ href: '/admin/content', label: 'Weekly materials' }}>
        <ItemMenu {...shared} consequence={scoreWarning(summary.attempts)} afterDelete="/admin/content" />
      </PageHead>
      <MaterialForm item={item}>
        <PublishPanel {...shared} issues={summary.issues} announcedAt={announcedAt} emailCount={emailCount} />
      </MaterialForm>
    </div>
  );
}
