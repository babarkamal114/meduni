'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Popover } from '@astryxdesign/core/Popover';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { AppIcon } from '@/components/dashboard/app-icon';
import { NotificationBell } from '@/components/dashboard/notification-bell';
import { SearchPalette } from '@/components/dashboard/search-palette';
import type { ShellUser } from './dashboard-shell';

export function initialsOf(name: string | null, email: string): string {
  const letters = (name ?? '').trim().split(/\s+/).filter(Boolean).map((word) => word[0]);
  return (letters.length > 1 ? `${letters[0]}${letters.at(-1)}` : (letters[0] ?? email[0] ?? 'M')).toUpperCase();
}

export function DashboardTopbar({ user }: { user: ShellUser | null }): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <header className="app-top">
      <Link href="/dashboard" className="app-top-logo">
        <Image src="/images/med-uni-logo.png" alt="MedUni" width={184} height={64} className="mu-logo" />
      </Link>
      <SearchPalette />
      <NotificationBell userId={user?.id ?? null} />
      <Popover
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        label="Account"
        alignment="end"
        width={260}
        padding={0}
        content={
          <div className="app-account" onClick={(event) => (event.target as HTMLElement).closest('a') && setIsOpen(false)}>
            <p>
              <strong>{user?.full_name ?? 'Your account'}</strong>
              {user?.email}
            </p>
            <Link href="/dashboard/settings">
              <AppIcon name="settings" />
              Settings
            </Link>
            <Link href="/">
              <AppIcon name="site" />
              MedUni website
            </Link>
            <form action={logoutAction}>
              <button type="submit">
                <AppIcon name="signout" />
                Sign out
              </button>
            </form>
          </div>
        }
      >
        <button type="button" className="app-round app-avatar" aria-label="Account menu">
          {initialsOf(user?.full_name ?? null, user?.email ?? '')}
        </button>
      </Popover>
    </header>
  );
}
