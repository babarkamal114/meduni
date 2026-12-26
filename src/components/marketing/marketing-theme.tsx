'use client';

import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import { Theme } from '@astryxdesign/core/theme';
import { meduniTheme } from '@/themes/meduni/meduni';

export function MarketingTheme({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <Theme theme={meduniTheme} mode="light">
      <InternationalizationProvider locale="en-GB">{children}</InternationalizationProvider>
    </Theme>
  );
}
