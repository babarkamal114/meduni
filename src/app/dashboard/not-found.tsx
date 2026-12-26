import { EmptyPanel } from '@/components/dashboard/empty-panel';

export default function DashboardNotFound(): React.ReactElement {
  return (
    <div className="app-page">
      <EmptyPanel icon="case" title="We could not find that" text="It may have been moved or taken down. Search for it, or go back to your overview." href="/dashboard" label="Go to overview" />
    </div>
  );
}
