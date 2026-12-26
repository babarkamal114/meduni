import type { Metadata } from 'next';
import { ItemList } from '@/components/admin/item-list';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { listCases } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Case studies' };

export default async function AdminCasesPage(): Promise<React.ReactElement> {
  const items = await listCases();
  return (
    <div className="app-page">
      <PageHead title="Case studies" text={items.length > 1 ? 'Learners see them in this order. Drag one to move it.' : undefined}>
        {items.length ? <LinkButton href="/admin/learning/case-studies/new" label="Add case study" size="md" /> : null}
      </PageHead>
      {items.length ? <ItemList kind="case" items={items} /> : <EmptyPanel icon="case" title="Nothing here yet" text="A case study walks learners through one patient, one decision at a time." href="/admin/learning/case-studies/new" label="Add case study" />}
    </div>
  );
}
