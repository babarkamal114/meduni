'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Switch } from '@astryxdesign/core/Switch';
import { useToast } from '@astryxdesign/core/Toast';
import { setLive, tellLearners, type AdminKind } from '@/app/admin/actions';
import { publishCourse } from '@/app/admin/learning/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import { ukDateTime } from '@/lib/utils/uk-time';

export interface PublishPanelProps {
  kind: AdminKind;
  id: string;
  title: string;
  isDraft: boolean;
  viewHref: string;
  issues: string[];
  announcedAt: string | null;
  emailCount: number;
  /** Something above it that is still a draft, so publishing this alone shows nothing. */
  parentDraft?: string;
  /** For a course: how many modules and lessons inside it are drafts. */
  draftsInside?: number;
}

export function PublishPanel({ kind, id, title, isDraft, viewHref, issues, announcedAt, emailCount, parentDraft, draftsInside = 0 }: PublishPanelProps): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const [isTelling, setIsTelling] = useState(false);
  const [byEmail, setByEmail] = useState(false);

  const change = (live: boolean): void =>
    start(async () => {
      const result = await setLive(kind, id, live).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
      if (!result.success) return void toast({ body: result.error, type: 'error' });
      toast({ body: live ? 'Published. Learners can see it now.' : 'Moved to drafts. Learners cannot see it now.' });
      router.refresh();
    });

  const publishAll = (): void =>
    start(async () => {
      const result = await publishCourse(id).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
      if (!result.success) return void toast({ body: result.error, type: 'error' });
      toast({ body: ('notice' in result && result.notice) || 'Published' });
      router.refresh();
    });

  return (
    <section className={`adm-publish ${isDraft ? 'is-draft' : ''}`}>
      <h2>{isDraft ? 'Draft' : 'Live'}</h2>
      <p>
        {isDraft ? 'Only admins can see this.' : parentDraft ? `This is ready, but learners will not see it until “${parentDraft}” is published.` : 'Learners can see this now.'}
      </p>
      {issues.length ? (
        <ul className="adm-issues">
          {issues.map((issue) => (
            <li key={issue}>
              <AppIcon name="warning" size={18} />
              {issue}
            </li>
          ))}
        </ul>
      ) : null}
      {draftsInside ? (
        <p>
          {draftsInside} {draftsInside === 1 ? 'module or lesson inside is a draft' : 'modules and lessons inside are drafts'}, so learners will not see {draftsInside === 1 ? 'it' : 'them'} yet.
        </p>
      ) : null}
      <div className="mu-actions">
        {draftsInside ? <Button label="Publish everything" variant="primary" size="md" isLoading={busy} onClick={publishAll} /> : null}
        {isDraft && draftsInside ? <Button label="Only the course" variant="secondary" size="md" isDisabled={busy} onClick={() => change(true)} /> : isDraft ? <Button label="Publish" variant="primary" size="md" isLoading={busy} onClick={() => change(true)} /> : <Button label="Move to drafts" variant="secondary" size="md" isLoading={busy} onClick={() => change(false)} />}
        <a className="app-textlink" href={viewHref} target="_blank" rel="noopener">
          {isDraft ? 'Preview' : 'Open page'}
        </a>
      </div>
      {!isDraft && !parentDraft ? (
        <div className="adm-tell">
          <p>{announcedAt ? `Learners were told about this on ${ukDateTime(announcedAt)}.` : 'Learners have not been told about this.'}</p>
          <Button label={announcedAt ? 'Tell them again' : 'Tell learners'} variant="secondary" size="md" onClick={() => setIsTelling(true)} />
        </div>
      ) : null}
      <Dialog isOpen={isTelling} onOpenChange={setIsTelling} width={460} padding={6} aria-label="Tell learners">
        <form
          className="adm-dialog"
          onSubmit={(event) => {
            event.preventDefault();
            start(async () => {
              const result = await tellLearners(kind, id, byEmail).catch(() => ({ success: false as const, error: 'That did not work. Check before trying again, in case it was sent.' }));
              toast(result.success ? { body: ('notice' in result && result.notice) || 'Notification sent' } : { body: result.error, type: 'error' });
              setIsTelling(false);
              setByEmail(false);
              router.refresh();
            });
          }}
        >
          <h2>Tell learners about “{title}”</h2>
          <p>Everyone gets a notification in their dashboard.</p>
          <Switch
            label="Email them as well"
            description={emailCount ? `Goes to ${emailCount.toLocaleString('en-GB')} ${emailCount === 1 ? 'person' : 'people'} who accept news by email.` : 'Nobody accepts news by email yet.'}
            labelPosition="start"
            labelSpacing="spread"
            width="100%"
            value={byEmail}
            onChange={setByEmail}
            isDisabled={!emailCount}
          />
          <div className="mu-actions">
            <Button type="submit" label={byEmail ? 'Send notification and email' : 'Send notification'} variant="primary" size="md" isLoading={busy} />
            <Button label="Not now" variant="secondary" size="md" onClick={() => setIsTelling(false)} />
          </div>
        </form>
      </Dialog>
    </section>
  );
}
