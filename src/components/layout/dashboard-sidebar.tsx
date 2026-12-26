'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import type { ShellUser } from './dashboard-shell';

interface NavItem {
  href: string;
  label: string;
  icon: AppIconName;
}

const MAIN: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: 'overview' },
  { href: '/dashboard/learning', label: 'My learning', icon: 'learning' },
  { href: '/dashboard/webinars', label: 'Webinars', icon: 'webinars' },
  { href: '/dashboard/tickets', label: 'Tickets', icon: 'tickets' },
  { href: '/dashboard/certificates', label: 'Certificates', icon: 'certificates' },
  { href: '/dashboard/activity', label: 'Activity', icon: 'activity' },
];

const isCurrent = (pathname: string, href: string): boolean =>
  href === '/dashboard' ? pathname === href : pathname.startsWith(href);

function NavLink({ item }: { item: NavItem }): React.ReactElement {
  const pathname = usePathname();
  return (
    <li>
      <Link href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
        <AppIcon name={item.icon} />
        {item.label}
      </Link>
    </li>
  );
}

export function DashboardSidebar({ user, isOpen }: { user: ShellUser | null; isOpen: boolean }): React.ReactElement {
  return (
    <nav className={`app-rail ${isOpen ? 'is-open' : ''}`} aria-label="Dashboard">
      <Link href="/dashboard" className="app-rail-logo">
        <Image src="/images/med-uni-logo.png" alt="MedUni" width={184} height={64} className="mu-logo" priority />
      </Link>
      <ul>
        {MAIN.map((item) => (
          <NavLink key={item.href} item={item} />
        ))}
      </ul>
      <ul className="app-rail-end">
        {user?.role === 'admin' ? <NavLink item={{ href: '/admin', label: 'Admin', icon: 'admin' }} /> : null}
        <NavLink item={{ href: '/dashboard/settings', label: 'Settings', icon: 'settings' }} />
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
  );
}

export function MobileTabs({ isMenuOpen, onMenu }: { isMenuOpen: boolean; onMenu: () => void }): React.ReactElement {
  const pathname = usePathname();
  return (
    <nav className="app-tabs" aria-label="Quick links">
      {MAIN.slice(0, 4).map((item) => (
        <Link key={item.href} href={item.href} aria-current={isCurrent(pathname, item.href) ? 'page' : undefined}>
          <AppIcon name={item.icon} />
          {item.label.replace('My l', 'L')}
        </Link>
      ))}
      <button type="button" onClick={onMenu} aria-expanded={isMenuOpen}>
        <AppIcon name={isMenuOpen ? 'close' : 'menu'} />
        More
      </button>
    </nav>
  );
}
