'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { DashboardSidebar, MobileTabs } from '@/components/layout/dashboard-sidebar';
import { DashboardTopbar } from '@/components/layout/dashboard-topbar';

export interface ShellUser {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: 'member' | 'admin';
}

interface DashboardShellProps {
  user: ShellUser | null;
  children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps): React.ReactElement {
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

  return (
    <div className="mu mu-app">
      <a className="mu-skip" href="#main">
        Skip to content
      </a>
      <DashboardSidebar user={user} isOpen={menuOpen} />
      {menuOpen ? <button type="button" className="app-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} /> : null}
      <div className="app-body">
        <DashboardTopbar user={user} />
        <main id="main">{children}</main>
      </div>
      <MobileTabs isMenuOpen={menuOpen} onMenu={() => setMenuOpen(!menuOpen)} />
    </div>
  );
}
