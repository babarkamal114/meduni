import type { Metadata } from 'next';
import '@astryxdesign/core/astryx.css';
import '@/themes/meduni/meduni.css';
import '@fontsource-variable/mona-sans/wdth.css';
import '@/app/(marketing)/marketing.css';
import '@/app/learner.css';
import { AuthStage } from '@/components/auth/auth-stage';
import { MarketingTheme } from '@/components/marketing/marketing-theme';

/** Sign-in and sign-up have nothing for a searcher to read. */
export const metadata: Metadata = { robots: { index: false } };

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  return (
    <MarketingTheme>
      <AuthStage>{children}</AuthStage>
    </MarketingTheme>
  );
}
