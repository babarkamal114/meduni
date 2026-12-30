import type { Metadata } from 'next';
import { FileStorage } from '@/components/admin/file-storage';
import { PricingForm } from '@/components/admin/pricing-form';
import { UnblockForm } from '@/components/admin/unblock-form';
import { AppIcon } from '@/components/dashboard/app-icon';
import { PageHead } from '@/components/dashboard/page-head';
import { listServices } from '@/lib/admin/services';
import { countBlockedEmails } from '@/lib/auth/blocked-emails';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { countOldFiles } from '@/lib/storage/move';
import { hasR2 } from '@/lib/storage/r2';
import { getPricingConfig } from '@/lib/data/settings';

export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettingsPage(): Promise<React.ReactElement> {
  await requireAdmin();
  const [pricing, blocked, oldFiles] = await Promise.all([getPricingConfig(), countBlockedEmails(), countOldFiles().catch(() => 0)]);
  return (
    <div className="app-page">
      <PageHead title="Settings" />
      <div className="app-settings">
        <section>
          <div>
            <h2>Pricing</h2>
            <p>What the public site says about price. Each webinar still has its own price.</p>
          </div>
          <PricingForm pricing={pricing} />
        </section>
        <section>
          <div>
            <h2>Blocked emails</h2>
            <p>{blocked === 0 ? 'None. You can block emails when you delete accounts.' : `${blocked} ${blocked === 1 ? 'email' : 'emails'} cannot sign up again.`}</p>
          </div>
          {blocked ? <UnblockForm /> : <span />}
        </section>
        <section>
          <div>
            <h2>File storage</h2>
            <p>{hasR2() ? 'New pictures, videos and PDFs go to Cloudflare. Videos and PDFs only open for people who may see them.' : 'Pictures, videos and PDFs can be kept on Cloudflare, which allows videos up to 5 GB.'}</p>
          </div>
          <FileStorage isReady={hasR2()} oldFiles={oldFiles} />
        </section>
        <section>
          <div>
            <h2>Connections</h2>
            <p>These come from the keys on your server. This checks that they are there, not that they are right.</p>
          </div>
          <ul className="adm-services">
            {listServices().map((service) => (
              <li key={service.name} className={service.ready ? '' : 'is-missing'}>
                <AppIcon name={service.ready ? 'check' : 'warning'} />
                <div>
                  <strong>{service.name}</strong>
                  {service.ready ? 'Keys are set' : `Not set up. ${service.without}`}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
