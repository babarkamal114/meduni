import Link from 'next/link';
import Image from 'next/image';
import { MobileMenu } from '@/components/layout/mobile-menu';
import { NavbarWrapper } from '@/components/layout/navbar-wrapper';
import { siteConfig } from '@/config/site';
import { LinkButton } from '@/components/marketing/link-button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { logoutAction } from '@/app/(auth)/actions/logout';
import { getUser } from '@/lib/auth/getUser';
import { ChevronDown } from 'lucide-react';

export async function Navbar() {
  const user = await getUser();

  return (
    <NavbarWrapper>
      <Link href="/" className="flex items-center">
        <Image
          src="/images/med-uni-logo.png"
          alt={`${siteConfig.name} logo`}
          width={184}
          height={56}
          priority
          className="mu-logo"
        />
      </Link>
      <div className="mu-nav-links">
        {siteConfig.navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
          >
            {link.label}
          </Link>
        ))}
      </div>
      <div className="mu-nav-account">
        {user ? (
          <>
            <LinkButton href="/dashboard" label="Dashboard" size="md" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="ml-3 flex items-center gap-2 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500/50 p-1"
                  aria-label="User menu"
                >
                  <Avatar className="h-9 w-9 border-2 border-slate-200">
                    {user.avatar_url ? (
                      <AvatarImage
                        src={user.avatar_url}
                        alt={user.full_name || user.email || ''}
                      />
                    ) : null}
                    <AvatarFallback className="bg-teal-500/10 text-teal-600 font-semibold">
                      {user.full_name
                        ? user.full_name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2)
                        : user.email?.[0].toUpperCase() || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-1.5 border-b">
                  <p className="text-sm font-medium">{user.full_name || 'User'}</p>
                  <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                </div>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard" className="cursor-pointer">
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings" className="cursor-pointer">
                    Settings
                  </Link>
                </DropdownMenuItem>
                <form action={logoutAction}>
                  <DropdownMenuItem asChild>
                    <button
                      type="submit"
                      className="w-full cursor-pointer text-destructive focus:text-destructive text-left"
                    >
                      Sign Out
                    </button>
                  </DropdownMenuItem>
                </form>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        ) : (
          <>
            <LinkButton href="/sign-in" label="Sign in" variant="ghost" size="md" />
            <LinkButton href="/sign-up" label="Create account" size="md" />
          </>
        )}
      </div>
      <MobileMenu
        user={user ? { email: user.email } : null}
        profile={user ? { full_name: user.full_name, avatar_url: user.avatar_url } : null}
        navLinks={[...siteConfig.navLinks]}
      />
    </NavbarWrapper>
  );
}
