import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage, type LegalSection } from '@/components/marketing/legal-page';
import { VideoMemorySwitch } from '@/components/marketing/video-memory-switch';
import { siteConfig } from '@/config/site';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = genMetadata({
  title: 'Cookies',
  description: 'The few cookies MedUni uses, what each one is for, and how to control them.',
  type: 'website',
  url: '/cookies',
});

const SECTIONS: LegalSection[] = [
  {
    id: 'what',
    title: 'What cookies are',
    body: (
      <p>
        Cookies are small files that a website saves in your browser. Browsers also have a storage area that works in a similar way. This page covers both.
      </p>
    ),
  },
  {
    id: 'ours',
    title: 'What we store',
    body: (
      <>
        <p>If you only look around, we store nothing. These are used once you sign in, sign up, buy, watch or ask the assistant something:</p>
        <div className="legal-table">
          <table>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">What it is for</th>
                <th scope="col">How long</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">sb-…-auth-token</th>
                <td>Keeps you signed in. The site cannot work for members without it.</td>
                <td>Until you sign out, or up to 400 days</td>
              </tr>
              <tr>
                <th scope="row">meduni_verify_email</th>
                <td>Remembers your address while you confirm it, so that we can check your code or send a new one.</td>
                <td>1 hour</td>
              </tr>
              <tr>
                <th scope="row">meduni_sign_in</th>
                <td>Remembers that your password was right while you type the code from your email.</td>
                <td>30 minutes, or until you are signed in</td>
              </tr>
              <tr>
                <th scope="row">meduni_order</th>
                <td>Remembers a ticket you buy without signing in, so that only you can see the page that follows.</td>
                <td>1 day</td>
              </tr>
              <tr>
                <th scope="row">Payment check (browser storage)</th>
                <td>Stops the same payment being counted twice.</td>
                <td>Until you close the tab</td>
              </tr>
              <tr>
                <th scope="row">meduni:chat, meduni:question (browser storage)</th>
                <td>Keeps your chat with the assistant as you move between pages, and passes a question to the contact form.</td>
                <td>Until you close the tab</td>
              </tr>
              <tr>
                <th scope="row">meduni:place, meduni:speed (browser storage)</th>
                <td>Remembers where you were in a video and the speed you chose. It stays on your device.</td>
                <td>Until you clear it</td>
              </tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: 'others',
    title: 'Cookies from other companies',
    body: (
      <ul>
        <li>
          <strong>Stripe</strong> loads when you open the payment window. It uses cookies to take the payment and prevent fraud. <a href="https://stripe.com/cookies-policy/legal">Stripe’s cookie policy</a>
        </li>
        <li>
          <strong>YouTube and Vimeo</strong> load only when you press play on one of their videos, and may then store their own cookies. <a href="https://policies.google.com/technologies/cookies">Google’s cookie information</a>, <a href="https://vimeo.com/legal/privacy">Vimeo’s privacy and cookie policies</a>
        </li>
        <li>
          <strong>Cloudflare</strong> may check that a sign-up comes from a person and not a bot.
        </li>
        <li>
          <strong>Zoom</strong> uses its own cookies if you join a session in your browser. <a href="https://www.zoom.com/en/trust/cookie-policy/">Zoom’s cookie policy</a>
        </li>
      </ul>
    ),
  },
  {
    id: 'banner',
    title: 'Why there is no cookie banner',
    body: <p>We do not use advertising or tracking cookies, or measure visits with analytics. What we store is there to do something you asked for, so there is nothing to accept or refuse. If that changes, we will ask you first.</p>,
  },
  {
    id: 'control',
    title: 'How to control them',
    body: (
      <>
        <VideoMemorySwitch />
        <p>You can also delete or block cookies in your browser’s settings. If you block the sign-in cookie, you will not be able to use your account.</p>
        <p>
          Questions? Email <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>. Our <Link href="/privacy">privacy policy</Link> covers everything else we do with your information.
        </p>
      </>
    ),
  },
];

export default function CookiesPage(): React.ReactElement {
  return (
    <LegalPage
      title="Cookies"
      updated="30 December 2026"
      short={['If you only look around, we store nothing in your browser.', 'Members get a cookie that keeps them signed in.', 'We use no advertising, tracking or analytics cookies.', 'Payment and video companies load only when you use them.']}
      sections={SECTIONS}
    />
  );
}
