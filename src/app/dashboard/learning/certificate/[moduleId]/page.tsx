import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { CertificateFrame } from '@/components/dashboard/certificate-frame';
import { DownloadCertificate } from '@/components/dashboard/download-certificate';
import { requireUser } from '@/lib/auth/requireUser';
import { canPrintName, formatCertificateDate } from '@/lib/certificate/design';
import { getCertificateData } from '@/lib/data/learning';
import { getOrCreateShareLink } from '../../actions';
import { ShareCertificateButton } from './share-certificate-button';

export const metadata: Metadata = { title: 'Certificate' };

interface CertificatePageProps {
  params: Promise<{ moduleId: string }>;
}

export default async function CertificatePage({ params }: CertificatePageProps): Promise<React.ReactElement> {
  const [{ moduleId }, user] = await Promise.all([params, requireUser()]);
  const data = await getCertificateData(user.id, moduleId);
  if (!data) notFound();
  const { url } = await getOrCreateShareLink(moduleId);
  const isReady = data.hasName && canPrintName(data.userName);

  return (
    <div className="app-page app-certificate">
      <Link href="/dashboard/certificates" className="app-back">
        <AppIcon name="back" size={18} />
        Certificates
      </Link>
      <h1 className="mu-visually-hidden">Certificate for {data.moduleTitle}</h1>
      {isReady ? null : (
        <p className="app-notice">
          {data.hasName ? 'The PDF can only show names in English letters. ' : 'Your certificate needs your name. '}
          <Link href="/dashboard/settings">{data.hasName ? 'Write yours that way in Settings' : 'Add it in Settings'}</Link>, then come back to download it.
        </p>
      )}
      <CertificateFrame data={data} shareUrl={url} />
      <div className="certificate-bar">
        <p>
          <strong>{data.userName}</strong>
          {data.moduleTitle}, {formatCertificateDate(data.certifiedAt)}
        </p>
        {isReady ? (
          <div className="mu-actions">
            <DownloadCertificate slug={data.moduleSlug} />
            {url ? <ShareCertificateButton shareUrl={url} /> : null}
          </div>
        ) : null}
      </div>
      {isReady ? (
        <p className="app-meta">
          Name not right? <Link href="/dashboard/settings">Change it in Settings</Link> and the certificate updates.
        </p>
      ) : null}
    </div>
  );
}
