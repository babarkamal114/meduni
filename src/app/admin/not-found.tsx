import { EmptyPanel } from '@/components/dashboard/empty-panel';

export default function AdminNotFound(): React.ReactElement {
  return (
    <div className="app-page">
      <EmptyPanel icon="case" title="We could not find that" text="It may have been deleted. Search for it, or go back to the overview." href="/admin" label="Go to overview" />
    </div>
  );
}
