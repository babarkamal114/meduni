'use client';

import { useId, useState } from 'react';
import { TextInput } from '@astryxdesign/core/TextInput';
import { createUpload } from '@/app/admin/actions';
import { AppIcon } from '@/components/dashboard/app-icon';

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

/** Sends a file straight to storage and gives back its address. */
export async function uploadFile(file: File, onProgress?: (percent: number) => void, signal?: AbortSignal): Promise<{ url: string } | { error: string }> {
  try {
    const ticket = await createUpload(file.type, file.size);
    if (!ticket.success) return { error: ticket.error };
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
    const address = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${ticket.bucket}/${ticket.path}?token=${encodeURIComponent(ticket.token)}`;
    const body = new FormData();
    body.append('cacheControl', '3600');
    body.append('', file);
    // XMLHttpRequest, because fetch cannot report how much of an upload has been sent.
    const { status, text } = await new Promise<{ status: number; text: string }>((resolve, reject) => {
      const request = new XMLHttpRequest();
      request.open('PUT', address);
      request.setRequestHeader('apikey', key);
      request.setRequestHeader('Authorization', `Bearer ${key}`);
      request.setRequestHeader('x-upsert', 'false');
      request.upload.onprogress = (event) => event.lengthComputable && onProgress?.(Math.round((event.loaded / event.total) * 100));
      request.onload = () => resolve({ status: request.status, text: request.responseText });
      request.onerror = () => reject(new Error('network'));
      request.onabort = () => reject(new DOMException('Stopped', 'AbortError'));
      signal?.addEventListener('abort', () => request.abort());
      request.send(body);
    });
    if (status < 300) return { url: ticket.publicUrl };
    if (status === 413 || /maximum allowed size|too large/i.test(text)) {
      return { error: 'Supabase refused this file because it is over your project’s upload limit (50 MB on the free plan). Raise the limit under Storage settings, or paste a video link instead.' };
    }
    return { error: 'The upload failed. Try again, or paste a link instead.' };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return { error: 'Upload stopped.' };
    return { error: 'The upload failed. Check your connection and try again.' };
  }
}

/** Takes a pasted link, a chosen file or a dropped one. */
export function UploadField({ kind, label, description, value, onChange, status }: UploadFieldProps): React.ReactElement {
  const id = useId();
  const [busy, setBusy] = useState(false);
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
    const result = await uploadFile(file);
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
        {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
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
