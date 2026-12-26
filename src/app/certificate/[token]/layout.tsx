import '@astryxdesign/core/astryx.css';
import '@/themes/meduni/meduni.css';
import '@fontsource-variable/mona-sans/wdth.css';
import '@/app/(marketing)/marketing.css';
import '@/app/learner.css';
import { Footer } from '@/components/layout/footer';
import { Navbar } from '@/components/layout/navbar';
import { MarketingTheme } from '@/components/marketing/marketing-theme';

export default function CertificateLayout({ children }: Readonly<{ children: React.ReactNode }>): React.ReactElement {
  return (
    <MarketingTheme>
      <div className="mu">
        <a className="mu-skip" href="#main">
          Skip to content
        </a>
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
      </div>
    </MarketingTheme>
  );
}
