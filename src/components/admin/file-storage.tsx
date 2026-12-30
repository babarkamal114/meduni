'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { endStorageTest, moveNextFile, startStorageTest } from '@/app/admin/files/actions';
import { put } from '@/lib/storage/upload';

type Note = { isError: boolean; text: string } | null;

/** The smallest PNG there is. */
const DOT = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

async function test(): Promise<Note> {
  const started = await startStorageTest();
  if ('error' in started) return { isError: true, text: started.error };
  const picture = new Blob([Uint8Array.from(atob(DOT), (letter) => letter.charCodeAt(0))], { type: 'image/png' });
  try {
    const { status } = await put(started.address, picture, { 'Content-Type': 'image/png' }, () => undefined);
    if (status >= 300) return { isError: true, text: `Cloudflare refused the upload (${status}). Give the key Object Read & Write on this bucket.` };
  } catch {
    return { isError: true, text: `The keys work, but the bucket does not accept uploads from ${window.location.origin}. Add that address to its CORS policy. The steps are in docs/files.md.` };
  }
  const { error } = await endStorageTest(started.key);
  return error ? { isError: true, text: error } : { isError: false, text: 'It works. A test file went up, came back and was removed.' };
}

/** Checks the Cloudflare connection, and moves the files that are still in Supabase. */
export function FileStorage({ isReady, oldFiles }: { isReady: boolean; oldFiles: number }): React.ReactElement {
  const router = useRouter();
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState<'test' | 'move' | null>(null);
  const [moved, setMoved] = useState(0);

  const runTest = async (): Promise<void> => {
    setBusy('test');
    setNote(null);
    setNote(await test().catch((): Note => ({ isError: true, text: 'The test could not finish. Check your connection and try again.' })));
    setBusy(null);
  };

  const runMove = async (): Promise<void> => {
    setBusy('move');
    setNote(null);
    setMoved(0);
    const problems: { address: string; text: string }[] = [];
    let count = 0;
    try {
      for (;;) {
        const result = await moveNextFile(problems.map((problem) => problem.address));
        if (result.done) break;
        if (result.error) problems.push({ address: result.address, text: result.error });
        else setMoved((count += 1));
      }
      setNote(
        problems.length
          ? { isError: true, text: `${count} moved, ${problems.length} not moved. ${problems[0].text}` }
          : { isError: false, text: `${count} ${count === 1 ? 'file' : 'files'} moved. Check a few lessons before you delete the old copies in Supabase.` }
      );
    } catch {
      setNote({ isError: true, text: `Stopped after ${count}. What has moved is safe. Choose Move again to carry on.` });
    }
    setBusy(null);
    router.refresh();
  };

  return (
    <div className="adm-storage">
      <div className="mu-actions">
        <Button label="Test the connection" variant="secondary" size="md" isLoading={busy === 'test'} isDisabled={!isReady || busy === 'move'} onClick={() => void runTest()} />
        {isReady && oldFiles ? (
          <Button label={busy === 'move' ? `Moving, ${moved} of ${oldFiles}` : `Move ${oldFiles} ${oldFiles === 1 ? 'file' : 'files'} from Supabase`} variant="secondary" size="md" isDisabled={busy !== null} onClick={() => void runMove()} />
        ) : null}
      </div>
      {isReady && oldFiles ? <p>Put this version of the site live, with the same keys, before you move files. An older version cannot show them. Keep this page open while they move.</p> : null}
      {isReady ? null : <p>Not set up yet, so files go to Supabase. The steps are in docs/files.md.</p>}
      <p role="status" className={note?.isError ? 'adm-problem' : ''}>
        {note?.text}
      </p>
    </div>
  );
}
