import type { Metadata } from 'next';
import { ItemList } from '@/components/admin/item-list';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { LinkButton } from '@/components/marketing/link-button';
import { listMaterials } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'Weekly materials' };

export default async function AdminMaterialsPage(): Promise<React.ReactElement> {
  const items = await listMaterials();
  return (
    <div className="app-page">
      <PageHead title="Weekly materials" text={items.length > 1 ? 'Learners see them in this order. Drag one to move it.' : undefined}>
        {items.length ? <LinkButton href="/admin/content/new" label="Add material" size="md" /> : null}
      </PageHead>
      {items.length ? <ItemList kind="material" items={items} /> : <EmptyPanel icon="notes" title="Nothing here yet" text="Share a PDF, a video or a quick quiz." href="/admin/content/new" label="Add material" />}
    </div>
  );
}
