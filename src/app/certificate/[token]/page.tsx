import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCertificateByShareToken } from '@/lib/data/learning';
import { siteConfig } from '@/config/site';
import { formatCertificateDate } from '@/lib/certificate/design';
import { CertificateFrame } from '@/components/dashboard/certificate-frame';

interface CertificatePublicPageProps {
  params: Promise<{ token: string }>;
}

export async function generateMetadata({ params }: CertificatePublicPageProps): Promise<Metadata> {
  const { token } = await params;
  const data = await getCertificateByShareToken(token);
  if (!data) return { title: 'Certificate', robots: { index: false } };

  const title = `${data.userName}, ${data.title} certificate`;
  const description = `${data.userName} finished ${data.title} with ${siteConfig.name}. See the certificate and check that it is genuine.`;
  const baseUrl = siteConfig.url.replace(/\/$/, '');
  const url = `${baseUrl}/certificate/${token}`;

  return {
    title,
    description,
    // It holds someone's name, so it is for people with the link and not for search results.
    robots: { index: false },
    openGraph: {
      title,
      description,
      url,
      siteName: siteConfig.name,
      images: siteConfig.ogImage ? [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.name }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function CertificatePublicPage({ params }: CertificatePublicPageProps): Promise<React.ReactElement> {
  const { token } = await params;
  const data = await getCertificateByShareToken(token);
  if (!data) notFound();
  return (
    <div className="certificate-public">
      <h1>This certificate is genuine</h1>
      <p>
        {siteConfig.name} issued it to {data.userName} for finishing {data.title}.
      </p>
      <CertificateFrame data={data} shareUrl={`${siteConfig.url.replace(/\/$/, '')}/certificate/${token}`} />
      <dl>
        <div>
          <dt>Awarded to</dt>
          <dd>{data.userName}</dd>
        </div>
        <div>
          <dt>{data.kind === 'course' ? 'Course' : 'Module'}</dt>
          <dd>{data.title}</dd>
        </div>
        <div>
          <dt>Completed</dt>
          <dd>{formatCertificateDate(data.certifiedAt)}</dd>
        </div>
        <div>
          <dt>Certificate number</dt>
          <dd>{data.number}</dd>
        </div>
      </dl>
    </div>
  );
}
