/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
        ],
      },
      { source: '/models/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
    ];
  },
  // The certificate PDF reads its font and drawings from disk, so they have to be deployed with it.
  outputFileTracingIncludes: {
    // Invoices are made after a payment, from the dashboard and in the email tests.
    '/api/invoices/*': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png'],
    '/api/webhooks/stripe': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png'],
    '/dashboard/**': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png'],
    '/webinars/**': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png'],
    '/admin/emails': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png'],
    '/**/opengraph-image*': ['./src/lib/certificate/assets/*.ttf', './public/images/logo-light.png', './public/images/plates/heart-dark.svg'],
    '/api/certificates/*': ['./src/lib/certificate/assets/*.ttf', './public/images/certificate-logo.png', './public/images/plates/heart-dark.svg'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
      },
    ],
  },
};

export default nextConfig;

