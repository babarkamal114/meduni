import type { Metadata } from 'next';
import { WebinarForm } from '@/components/admin/webinar-form';
import { PageHead } from '@/components/dashboard/page-head';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getPricingConfig } from '@/lib/data/settings';
import { isZoomConfigured } from '@/lib/integrations/zoom';

export const metadata: Metadata = { title: 'New webinar' };

export default async function NewWebinarPage(): Promise<React.ReactElement> {
  await requireAdmin();
  const { default_price: defaultPrice } = await getPricingConfig();
  return (
    <div className="app-page">
      <PageHead title="New webinar" back={{ href: '/admin/webinars', label: 'Webinars' }} />
      <WebinarForm zoomReady={isZoomConfigured()} defaultPrice={defaultPrice} />
    </div>
  );
}
