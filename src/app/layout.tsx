import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Poppins, Instrument_Serif, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './layers.css'; // first: declares the cascade-layer order
import './globals.css';
import { siteConfig } from '@/config/site';
import { QueryProvider } from '@/components/providers/query-provider';
import { StripeWebinarPaymentReturnSync } from '@/components/providers/stripe-webinar-payment-return';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  // Only a few older parts use this, so it must not hold up every page.
  preload: false,
  variable: '--font-poppins',
});

const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: ['400'],
  preload: false,
  variable: '--font-instrument-serif',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  preload: false,
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  preload: false,
  variable: '--font-jetbrains-mono',
});

export const metadata: Metadata = {
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  // Codes from Google Search Console and Bing Webmaster Tools, if you verify with a tag.
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: siteConfig.name,
    description: siteConfig.description,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html
      lang="en-GB"
      data-scroll-behavior="smooth"
      className={`${poppins.variable} ${instrumentSerif.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <QueryProvider>
          <Suspense fallback={null}>
            <StripeWebinarPaymentReturnSync />
          </Suspense>
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}

