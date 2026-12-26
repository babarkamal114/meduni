'use client';

import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';

export function ShareCertificateButton({ shareUrl }: { shareUrl: string }): React.ReactElement {
  const toast = useToast();
  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ body: 'Link copied. Anyone with it can see this certificate.' });
    } catch {
      toast({ body: `Copy this link: ${shareUrl}` });
    }
  };
  return <Button label="Copy share link" variant="secondary" size="lg" onClick={() => void copy()} />;
}
