'use client';

import { useEffect } from 'react';
import { Button } from '@astryxdesign/core/Button';

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }): React.ReactElement {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="app-page">
      <div className="app-empty" role="alert">
        <h2>This page did not load</h2>
        <p>Your work is safe. Try again, and if it keeps happening, tell us what you were doing.</p>
        <Button label="Try again" variant="primary" size="md" onClick={reset} />
      </div>
    </div>
  );
}
