import '@astryxdesign/core/astryx.css';
import '@/themes/meduni/meduni.css';
import '@fontsource-variable/mona-sans/wdth.css';
import './marketing.css';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Assistant } from '@/components/chatbot/assistant';
import { MarketingTheme } from '@/components/marketing/marketing-theme';
import { ScrollToHash } from '@/components/marketing/scroll-to-hash';

export default async function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): Promise<React.ReactElement> {
  return (
    <MarketingTheme>
      <div className="mu">
        <a className="mu-skip" href="#main">
          Skip to content
        </a>
        <ScrollToHash />
        <Navbar />
        <main id="main">{children}</main>
        <Footer />
        <Assistant />
      </div>
    </MarketingTheme>
  );
}
