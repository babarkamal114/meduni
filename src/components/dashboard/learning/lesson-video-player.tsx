'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ReactPlayer from 'react-player';
import { FORGET } from '@/lib/utils/video-memory';
import { AppIcon } from '../app-icon';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function clock(seconds: number): string {
  const whole = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const two = (value: number): string => String(value).padStart(2, '0');
  const hours = Math.floor(whole / 3600);
  return `${hours ? `${hours}:${two(Math.floor((whole % 3600) / 60))}` : Math.floor(whole / 60)}:${two(whole % 60)}`;
}

function read(key: string): number {
  try {
    if (window.localStorage.getItem(FORGET)) return 0;
    return Number(window.localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

function write(key: string, value: number): void {
  try {
    if (window.localStorage.getItem(FORGET)) return;
    window.localStorage.setItem(key, String(value));
  } catch {
    // Private browsing: the video just starts from the beginning next time.
  }
}

/** YouTube and Vimeo store things in the browser as soon as they load, so they wait to be asked. */
const outsider = (url: string): string | null => (/youtu\.?be/i.test(url) ? 'YouTube' : /vimeo\.com/i.test(url) ? 'Vimeo' : null);

/** Video with speed control. Remembers the place on this device and picks up from it. */
export function LessonVideoPlayer({ url: latest, storageId }: { url: string; storageId: string }): React.ReactElement {
  // Private videos get a new address each time the page refreshes. Keep the first, or the video would start again.
  const [url] = useState(latest);
  const placeKey = `meduni:place:${storageId}`;
  const media = useRef<HTMLVideoElement | null>(null);
  const frame = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [resume, setResume] = useState(0);
  const [failed, setFailed] = useState(false);
  const host = outsider(url);
  const [isAllowed, setIsAllowed] = useState(!host);
  const saved = useRef(0);

  useEffect(() => {
    setResume(read(placeKey));
    setSpeed(read('meduni:speed') || 1);
  }, [placeKey]);

  const seek = useCallback((to: number) => {
    if (!media.current) return;
    media.current.currentTime = to;
    setTime(to);
  }, []);

  const onTime = (event: React.SyntheticEvent<HTMLVideoElement>): void => {
    const now = event.currentTarget.currentTime;
    setTime(now);
    if (Math.abs(now - saved.current) < 4) return;
    saved.current = now;
    // Finished, or as good as: start from the beginning next time.
    write(placeKey, duration && now > duration - 15 ? 0 : now);
  };

  const onKeyDown = (event: React.KeyboardEvent): void => {
    if ((event.target as HTMLElement).closest('select, input, button') && event.key === ' ') return;
    if (event.key === ' ' || event.key === 'k') setPlaying((now) => !now);
    else if (event.key === 'ArrowLeft') seek(Math.max(0, time - 10));
    else if (event.key === 'ArrowRight') seek(Math.min(duration, time + 10));
    else if (event.key === 'm') setMuted((now) => !now);
    else return;
    event.preventDefault();
  };

  if (failed) {
    return (
      <p className="app-notice" role="alert">
        This video could not be loaded. Refresh the page, or <a href="/contact">tell us</a> if it keeps happening.
      </p>
    );
  }

  if (!isAllowed) {
    return (
      <div className="app-video is-waiting">
        <button
          type="button"
          onClick={() => {
            setIsAllowed(true);
            setPlaying(true);
          }}
        >
          <AppIcon name="play" size={40} />
          Play video
        </button>
        <p>
          This plays from {host}, which may store cookies. <a href="/cookies">About cookies</a>
        </p>
      </div>
    );
  }

  return (
    <div ref={frame} className="app-video" onKeyDown={onKeyDown}>
      <div>
        <ReactPlayer
          ref={media}
          src={url}
          width="100%"
          height="100%"
          controls={false}
          playing={playing}
          muted={muted}
          playbackRate={speed}
          playsInline
          onDurationChange={(event) => setDuration(event.currentTarget.duration || 0)}
          onTimeUpdate={onTime}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            write(placeKey, 0);
            window.dispatchEvent(new Event('meduni:watched'));
          }}
          onError={() => setFailed(true)}
        />
        {!playing && time === 0 && resume > 20 ? (
          <button
            type="button"
            className="app-resume"
            onClick={() => {
              seek(resume);
              setPlaying(true);
            }}
          >
            <AppIcon name="play" /> Carry on from {clock(resume)}
          </button>
        ) : null}
      </div>
      <div className="app-video-bar">
        <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>
          <AppIcon name={playing ? 'pause' : 'play'} />
        </button>
        <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? 'Turn sound on' : 'Mute'}>
          <AppIcon name={muted ? 'mute' : 'volume'} />
        </button>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={1}
          value={Math.min(time, duration || 1)}
          aria-label="Position"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          style={{ '--at': `${duration ? (time / duration) * 100 : 0}%` } as React.CSSProperties}
          onChange={(event) => seek(Number(event.target.value))}
        />
        <span>
          {clock(time)} / {clock(duration)}
        </span>
        <select
          value={speed}
          aria-label="Speed"
          onChange={(event) => {
            const next = Number(event.target.value);
            setSpeed(next);
            write('meduni:speed', next);
          }}
        >
          {SPEEDS.map((value) => (
            <option key={value} value={value}>
              {value}×
            </option>
          ))}
        </select>
        <button type="button" aria-label="Full screen" onClick={() => void frame.current?.requestFullscreen?.().catch(() => undefined)}>
          <AppIcon name="expand" />
        </button>
      </div>
    </div>
  );
}
