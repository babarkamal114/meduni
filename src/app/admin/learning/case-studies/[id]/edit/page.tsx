import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CaseForm } from '@/components/admin/case-form';
import { ItemMenu } from '@/components/admin/item-menu';
import { PublishPanel } from '@/components/admin/publish-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { scoreWarning } from '@/lib/admin/warnings';
import { countEmailRecipients, getAnnouncedAt, listCases } from '@/lib/data/admin';
import { getCaseStudyById } from '@/lib/data/learning';

export const metadata: Metadata = { title: 'Edit case study' };

export default async function EditCasePage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const summary = (await listCases()).find((entry) => entry.id === id);
  const item = summary ? await getCaseStudyById(id) : null;
  if (!summary || !item) notFound();
  const shared = { kind: 'case' as const, id, title: item.title, isDraft: summary.isDraft, viewHref: `/dashboard/learning/case-study/${id}` };
  const [announcedAt, emailCount] = await Promise.all([getAnnouncedAt(id, shared.viewHref), countEmailRecipients()]);
  return (
    <div className="app-page">
      <PageHead title={item.title} back={{ href: '/admin/learning/case-studies', label: 'Case studies' }}>
        <ItemMenu {...shared} consequence={scoreWarning(summary.attempts)} afterDelete="/admin/learning/case-studies" />
      </PageHead>
      <CaseForm item={item}>
        <PublishPanel {...shared} issues={summary.issues} announcedAt={announcedAt} emailCount={emailCount} />
      </CaseForm>
    </div>
  );
}
