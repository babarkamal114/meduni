import Image from 'next/image';
import Link from 'next/link';
import { LinkButton } from '@/components/marketing/link-button';
import { siteConfig } from '@/config/site';
import { getUser } from '@/lib/auth/getUser';

const LEGAL = [
  { href: '/privacy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms' },
  { href: '/cookies', label: 'Cookies' },
];

/** A long, quiet heart trace with a beat every 240 units. */
const TRACE = Array.from({ length: 12 }, (_, i) => `${i ? 'L' : 'M'}${i * 240} 34h92l9-7 9 7h12l6 5 9-37 10 46 7-14h14l11-9 12 9h49`).join('');

export async function Footer(): Promise<React.ReactElement> {
  const user = await getUser();
  const { company, contactEmail, footerLinks, name } = siteConfig;
  return (
    <footer className="mu-footer">
      <div className="mu-footer-lead">
        <div>
          <h2>Your next patient will not read the textbook</h2>
          <p>{user ? 'Pick up your course where you left it, or join a live case.' : 'Practise on ours first. Courses and case studies are free with an account.'}</p>
          <div className="mu-actions">
            <LinkButton href={user ? '/dashboard/learning' : '/sign-up'} label={user ? 'Carry on learning' : 'Create a free account'} />
            <LinkButton href="/webinars" label="See live webinars" variant="secondary" />
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/plates/heart-dark.svg" alt="" loading="lazy" />
      </div>
      <svg className="mu-footer-trace" viewBox="0 0 2880 52" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d={TRACE} />
      </svg>
      <div className="mu-footer-links">
        <div>
          <Image src="/images/logo-light.png" alt={name} width={552} height={169} />
          <p>Clinical teaching for medical students, through real cases.</p>
        </div>
        {footerLinks.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <div>
          <h3>Talk to us</h3>
          <ul>
            <li>
              <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
            </li>
            <li>
              <Link href="/contact">Send a message</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="mu-footer-end">
        <p>
          © {new Date().getFullYear()} {company.name}. Registered in England and Wales, company number {company.number}.
          <br />
          Registered office: {company.address}
        </p>
        <ul>
          {LEGAL.map((link) => (
            <li key={link.href}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
