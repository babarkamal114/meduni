'use client';

import { useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { FORGET, forgetVideos } from '@/lib/utils/video-memory';

/** Lets anyone stop the site remembering their place in videos, on this device. */
export function VideoMemorySwitch(): React.ReactElement {
  const [isOff, setIsOff] = useState(false);
  useEffect(() => {
    try {
      setIsOff(Boolean(window.localStorage.getItem(FORGET)));
    } catch {
      // Storage is blocked, so nothing is being remembered anyway.
    }
  }, []);
  const change = (): void => {
    try {
      if (isOff) window.localStorage.removeItem(FORGET);
      else forgetVideos();
      setIsOff(!isOff);
    } catch {
      setIsOff(true);
    }
  };
  return (
    <div className="legal-switch">
      <p role="status">{isOff ? 'We are not remembering your place in videos on this device.' : 'We remember your place in videos and the speed you chose, on this device only.'}</p>
      <Button label={isOff ? 'Remember my place' : 'Stop and clear it'} variant="secondary" size="md" onClick={change} />
    </div>
  );
}
