'use client';

import { useId, useState } from 'react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { AppIcon } from '@/components/dashboard/app-icon';
import { uploadFile } from '@/lib/storage/upload';

const ACCEPT = {
  picture: 'image/jpeg,image/png,image/webp,image/gif',
  pdf: 'application/pdf',
  video: 'video/mp4,video/webm',
};

interface UploadFieldProps {
  kind: keyof typeof ACCEPT;
  label: string;
  description?: string;
  value: string;
  onChange: (url: string) => void;
  status?: { type: 'error'; message: string };
}

/** Takes a pasted link, a chosen file or a dropped one. */
export function UploadField({ kind, label, description, value, onChange, status }: UploadFieldProps): React.ReactElement {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (file?: File): Promise<void> => {
    if (!file || busy) return;
    if (!ACCEPT[kind].split(',').includes(file.type)) {
      setError({ picture: 'Choose a JPG, PNG, WebP or GIF.', pdf: 'Choose a PDF.', video: 'Choose an MP4 or WebM video.' }[kind]);
      return;
    }
    setError(null);
    setBusy(true);
    setPercent(0);
    const result = await uploadFile(file, setPercent);
    setBusy(false);
    if ('error' in result) setError(result.error);
    else onChange(result.url);
  };

  return (
    <div
      className={`adm-upload ${over ? 'is-over' : ''}`}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes('Files')) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        if (!event.dataTransfer.files.length) return;
        event.preventDefault();
        setOver(false);
        void send(event.dataTransfer.files[0]);
      }}
    >
      {kind === 'picture' && value ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" />
      ) : null}
      <TextInput
        label={label}
        description={description}
        placeholder="Paste a link, or upload a file"
        width="100%"
        value={value}
        onChange={onChange}
        hasClear
        status={error ? { type: 'error', message: error } : status}
      />
      <label htmlFor={id} className="adm-file" aria-disabled={busy}>
        <AppIcon name="upload" size={19} />
        {busy ? `Uploading, ${percent}%` : value ? 'Replace' : 'Upload'}
      </label>
      <input
        id={id}
        type="file"
        className="mu-visually-hidden"
        accept={ACCEPT[kind]}
        disabled={busy}
        onChange={(event) => {
          void send(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </div>
  );
}
