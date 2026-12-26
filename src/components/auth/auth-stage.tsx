'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Specimen } from '@/components/marketing/specimen/specimen';

const StageContext = createContext<(progress: number) => void>(() => undefined);

/** Tells the heart beside the form how far through the form you are, from 0 to 1. */
export function useStageProgress(progress: number): void {
  const set = useContext(StageContext);
  useEffect(() => {
    set(progress);
  }, [set, progress]);
}

export function AuthStage({ children }: { children: React.ReactNode }): React.ReactElement {
  const [progress, setProgress] = useState(0);
  const [wide, setWide] = useState(false);

  // Phones get the form alone, so the model is never downloaded there.
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1000px)');
    const update = (): void => setWide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return (
    <StageContext.Provider value={setProgress}>
      <div className="mu auth">
        <main>
          <Link href="/" className="auth-logo">
            <Image src="/images/med-uni-logo.png" alt="MedUni home" width={184} height={64} className="mu-logo" priority />
          </Link>
          <div>{children}</div>
        </main>
        <aside aria-hidden="true">{wide ? <Specimen id="heart" slice={0.14 + progress * 0.86} /> : null}</aside>
      </div>
    </StageContext.Provider>
  );
}
