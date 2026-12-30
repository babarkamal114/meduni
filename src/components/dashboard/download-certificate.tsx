'use client';

import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';

interface DownloadCertificateProps {
  /** The certificate’s address part, from its data. */
  certificateRef: string;
  variant?: 'primary' | 'secondary';
  size?: 'md' | 'lg';
}

/** Makes the PDF, then saves it. It takes a moment, so the button shows that it is working. */
export function DownloadCertificate({ certificateRef, variant = 'primary', size = 'lg' }: DownloadCertificateProps): React.ReactElement {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const download = async (): Promise<void> => {
    setBusy(true);
    try {
      const response = await fetch(`/api/certificates/${certificateRef}`);
      if (!response.ok) throw new Error(String(response.status));
      const address = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = address;
      link.download = response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1] ?? 'meduni-certificate.pdf';
      link.click();
      setTimeout(() => URL.revokeObjectURL(address), 10_000);
    } catch {
      toast({ body: 'The PDF could not be made. Check your connection and try again.', type: 'error' });
    } finally {
      setBusy(false);
    }
  };
  return <Button label="Download PDF" variant={variant} size={size} isLoading={busy} onClick={() => void download()} />;
}
