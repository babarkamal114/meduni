'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayerProvider } from '@astryxdesign/core/Layer';
import { DropdownMenu } from '@astryxdesign/core/DropdownMenu';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { getAdminEntries } from '@/app/admin/search';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { SearchPalette } from '@/components/dashboard/search-palette';

const NAV: { href: string; label: string; short: string; icon: AppIconName }[] = [
  { href: '/admin', label: 'Overview', short: 'Overview', icon: 'overview' },
  { href: '/admin/webinars', label: 'Webinars', short: 'Webinars', icon: 'webinars' },
  { href: '/admin/courses', label: 'Courses', short: 'Courses', icon: 'learning' },
  { href: '/admin/learning/case-studies', label: 'Case studies', short: 'Cases', icon: 'case' },
  { href: '/admin/content', label: 'Weekly materials', short: 'Materials', icon: 'pdf' },
  { href: '/admin/people', label: 'People', short: 'People', icon: 'people' },
  { href: '/admin/emails', label: 'Emails', short: 'Emails', icon: 'mail' },
];

const CREATE = [
  { label: 'Webinar', href: '/admin/webinars/new' },
  { label: 'Course', href: '/admin/courses/new' },
  { label: 'Case study', href: '/admin/learning/case-studies/new' },
  { label: 'Weekly material', href: '/admin/content/new' },
];

const PAGES = [...NAV, { href: '/admin/settings', label: 'Settings' }].map(({ href, label }) => ({ id: href, label, href, group: 'Pages' })).concat(
  CREATE.map(({ href, label }) => ({ id: href, label: `New ${label.toLowerCase()}`, href, group: 'Create' }))
);

const isCurrent = (pathname: string, href: string): boolean => {
  if (href === '/admin') return pathname === href;
  // Modules and lessons belong to a course, but keep their own addresses.
  return pathname.startsWith(href) || (href === '/admin/courses' && pathname.startsWith('/admin/learning/modules'));
};

export function AdminShell({ children }: { children: React.ReactNode }): React.ReactElement {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const link = (item: { href: string; label: string; icon: AppIconName }): React.ReactElement => (
    <li key={item.href}>
      <Link href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
        <AppIcon name={item.icon} />
        {item.label}
      </Link>
    </li>
  );

  return (
    <div className="mu mu-app mu-admin">
      <a className="mu-skip" href="#main">
        Skip to content
      </a>
      <nav className={`app-rail ${menuOpen ? 'is-open' : ''}`} aria-label="Admin">
        <Link href="/admin" className="app-rail-logo">
          <Image src="/images/med-uni-logo.png" alt="MedUni" width={184} height={64} className="mu-logo" priority />
          <span>Admin</span>
        </Link>
        <ul>{NAV.map(link)}</ul>
        <ul className="app-rail-end">
          {link({ href: '/admin/settings', label: 'Settings', icon: 'settings' })}
          {link({ href: '/dashboard', label: 'Learner view', icon: 'site' })}
          <li>
            <form action={logoutAction}>
              <button type="submit">
                <AppIcon name="signout" />
                Sign out
              </button>
            </form>
          </li>
        </ul>
      </nav>
      {menuOpen ? <button type="button" className="app-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} /> : null}
      <div className="app-body">
        <header className="app-top">
          <Link href="/admin" className="app-top-logo">
            <Image src="/images/med-uni-logo.png" alt="MedUni admin" width={184} height={64} className="mu-logo" />
          </Link>
          <SearchPalette pages={PAGES} load={getAdminEntries} placeholder="Search webinars, lessons and people" />
          <DropdownMenu button={{ label: 'New', variant: 'primary', size: 'md' }} items={CREATE} alignment="end" />
        </header>
        <main id="main">
          {/* Keeps messages above the save bar. */}
          <LayerProvider inset={{ blockEnd: 84 }}>{children}</LayerProvider>
        </main>
      </div>
      <nav className="app-tabs" aria-label="Quick links">
        {[NAV[0], NAV[1], NAV[2], NAV[5]].map((item) => (
          <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
            <AppIcon name={item.icon} />
            {item.short}
          </Link>
        ))}
        <button type="button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
          <AppIcon name={menuOpen ? 'close' : 'menu'} />
          More
        </button>
      </nav>
    </div>
  );
}
