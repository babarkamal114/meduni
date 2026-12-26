import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';

interface GenerateMetadataOptions {
  title: string;
  description: string;
  image?: string;
  /** The route has its own opengraph-image file, which a picture set here would override. */
  hasOwnImage?: boolean;
  type?: 'website' | 'article';
  url?: string;
}

export function generateMetadata({
  title,
  description,
  image,
  hasOwnImage = false,
  type = 'website',
  url,
}: GenerateMetadataOptions): Metadata {
  const fullTitle = `${title} | ${siteConfig.name}`;
  const ogImage = image || siteConfig.ogImage;
  const canonicalUrl = `${siteConfig.url}${url && url !== '/' ? url : ''}`;

  return {
    // The root layout adds the site name, so it is never repeated here.
    title,
    description,
    metadataBase: new URL(siteConfig.url),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type,
      locale: 'en_GB',
      url: canonicalUrl,
      title: fullTitle,
      description,
      siteName: siteConfig.name,
      ...(!hasOwnImage && { images: [{ url: ogImage, width: 1200, height: 630, alt: title }] }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      ...(!hasOwnImage && { images: [ogImage] }),
    },
  };
}

