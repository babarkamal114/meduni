'use client';

import { useId, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import { Button } from '@astryxdesign/core/Button';
import { AppIcon } from '@/components/dashboard/app-icon';
import { uploadFile } from '@/lib/storage/upload';

const TYPES = ['video/mp4', 'video/webm'];

interface VideoFieldProps {
  value: string;
  onChange: (url: string) => void;
  onLength: (minutes: number) => void;
  error?: string;
}

/** Upload, drop or link a video, then watch it back in place. */
export function VideoField({ value, onChange, onLength, error }: VideoFieldProps): React.ReactElement {
  const id = useId();
  const [typed, setTyped] = useState('');
  const [sent, setSent] = useState<{ name: string; percent: number } | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isOver, setIsOver] = useState(false);
  const stop = useRef<AbortController>(undefined);
  const message = problem ?? error;

  const send = async (file?: File): Promise<void> => {
    if (!file || sent) return;
    if (!TYPES.includes(file.type)) return setProblem('Use an MP4 or WebM video. Most phones and editors can export MP4.');
    setProblem(null);
    setSent({ name: file.name, percent: 0 });
    stop.current = new AbortController();
    const result = await uploadFile(file, (percent) => setSent({ name: file.name, percent }), stop.current.signal);
    setSent(null);
    if ('error' in result) setProblem(result.error);
    else onChange(result.url);
  };

  const useLink = (): void => {
    const url = typed.trim();
    if (!url) return;
    const full = /^https?:\/\//.test(url) ? url : `https://${url}`;
    if (!ReactPlayer.canPlay?.(full)) return setProblem('That link cannot be played here. Use a YouTube or Vimeo page, or a direct link to an MP4.');
    setProblem(null);
    setTyped('');
    onChange(full);
  };

  if (value) {
    return (
      <div className="video-set">
        <div>
          <ReactPlayer
            src={value}
            width="100%"
            height="100%"
            controls
            onDurationChange={(event) => {
              const seconds = event.currentTarget.duration;
              if (Number.isFinite(seconds) && seconds > 0) onLength(Math.max(1, Math.round(seconds / 60)));
            }}
            onError={() => setProblem('This video does not play. Check that the link is right and the video is not private.')}
          />
        </div>
        <p>
          <span>{value.startsWith('/files/') ? 'Stored on Cloudflare. Only learners with access can watch it.' : value.replace(/^https?:\/\/(www\.)?/, '')}</span>
          <Button label="Change video" variant="secondary" size="md" onClick={() => onChange('')} />
        </p>
        {message ? (
          <p className="adm-problem" role="alert">
            {message}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      <div
        className={`video-drop ${isOver ? 'is-over' : ''}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={() => setIsOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsOver(false);
          void send(event.dataTransfer.files[0]);
        }}
      >
        {sent ? (
          <div className="video-sending" role="status">
            <p>
              <strong>{sent.name}</strong>
              {sent.percent < 100 ? `${sent.percent}% uploaded` : 'Finishing off'}
            </p>
            <progress max={100} value={sent.percent} aria-label="Upload progress" />
            <Button label="Stop upload" variant="secondary" size="md" onClick={() => stop.current?.abort()} />
          </div>
        ) : (
          <>
            <AppIcon name="video" size={40} />
            <p>
              <strong>Drop a video here</strong>
              or{' '}
              <label htmlFor={id}>
                choose a file
                <input
                  id={id}
                  type="file"
                  className="mu-visually-hidden"
                  accept={TYPES.join()}
                  onChange={(event) => {
                    void send(event.target.files?.[0]);
                    event.target.value = '';
                  }}
                />
              </label>
              . MP4 or WebM.
            </p>
            <div className="video-link">
              <input
                aria-label="Video link"
                placeholder="Or paste a YouTube, Vimeo or MP4 link"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  useLink();
                }}
              />
              <Button label="Use link" variant="secondary" size="md" isDisabled={!typed.trim()} onClick={useLink} />
            </div>
          </>
        )}
      </div>
      {message ? (
        <p className="adm-problem" role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
