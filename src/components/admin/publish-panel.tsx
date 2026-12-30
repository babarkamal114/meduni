'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Switch } from '@astryxdesign/core/Switch';
import { useToast } from '@astryxdesign/core/Toast';
import { setLive, tellLearners, type AdminKind } from '@/app/admin/actions';
import { publishTree } from '@/app/admin/learning/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import { ukDateTime } from '@/lib/utils/uk-time';
import { saveOpenForm, useUnsaved } from './use-editor';

export interface Issue {
  text: string;
  /** Where to go to fix it. */
  href?: string;
}

export interface PublishPanelProps {
  kind: AdminKind;
  id: string;
  title: string;
  isDraft: boolean;
  viewHref: string;
  issues: (string | Issue)[];
  announcedAt: string | null;
  emailCount: number;
  /** Titles of the module and course above it that are drafts, so learners cannot reach it yet. */
  draftsAbove?: string[];
  /** For a course or module: how many drafts are inside it. */
  draftsInside?: number;
  /** A module that no course holds, which learners cannot reach. */
  isLoose?: boolean;
}

type Outcome = { success: true; notice?: string } | { success: false; error: string };

export function PublishPanel({ kind, id, title, isDraft, viewHref, issues, announcedAt, emailCount, draftsAbove = [], draftsInside = 0, isLoose = false }: PublishPanelProps): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const [isTelling, setIsTelling] = useState(false);
  const [byEmail, setByEmail] = useState(false);
  const isUnsaved = useUnsaved();
  const above = draftsAbove.map((name) => `“${name}”`).join(' and ');
  const isHidden = draftsAbove.length > 0 || isLoose;
  const isTree = kind === 'course' || kind === 'module' || kind === 'lesson';

  /** Saves the open form first, so what goes live is what is on the screen. */
  const run = (action: () => Promise<Outcome>, done: string, saveFirst = true): void =>
    start(async () => {
      if (saveFirst && !(await saveOpenForm())) return;
      const result = await action().catch((): Outcome => ({ success: false, error: 'That did not work. Try again.' }));
      if (!result.success) return void toast({ body: result.error, type: 'error' });
      toast({ body: result.notice ?? done });
      router.refresh();
    });
  const live = isHidden ? 'Published. Learners still cannot reach it.' : 'Published. Learners can see it now.';
  const publish = isUnsaved ? 'Save and publish' : 'Publish';

  return (
    <section className={`adm-publish ${isDraft ? 'is-draft' : ''}`}>
      <h2>{isDraft ? 'Draft' : isHidden ? 'Ready, but hidden' : 'Live'}</h2>
      <p>{isDraft ? 'Only admins can see this.' : isHidden ? 'This is published, but learners cannot reach it yet.' : 'Learners can see this now.'}</p>
      {draftsAbove.length ? (
        <p>
          {above} {draftsAbove.length === 1 ? 'is still a draft' : 'are still drafts'}, which hides everything inside.
        </p>
      ) : null}
      {isLoose ? (
        <p>
          It is not in a course. <Link href="/admin/courses">Put it in one</Link> so learners can find it.
        </p>
      ) : null}
      {issues.length ? (
        <ul className="adm-issues">
          {issues.map((issue) => {
            const { text, href } = typeof issue === 'string' ? { text: issue, href: undefined } : issue;
            return (
              <li key={text}>
                <AppIcon name="warning" size={18} />
                {href ? <Link href={href}>{text}</Link> : text}
              </li>
            );
          })}
        </ul>
      ) : null}
      {draftsInside ? (
        <p>
          {draftsInside} {draftsInside === 1 ? 'draft inside is' : 'drafts inside are'} hidden from learners.
        </p>
      ) : null}
      <div className="mu-actions">
        {draftsInside && (kind === 'course' || kind === 'module') ? (
          <Button label={isDraft ? 'Publish everything' : 'Publish the drafts inside'} variant="primary" size="md" isLoading={busy} onClick={() => run(() => publishTree(kind, id), live)} />
        ) : isDraft ? (
          <Button label={publish} variant="primary" size="md" isLoading={busy} onClick={() => run(() => setLive(kind, id, true), live)} />
        ) : draftsAbove.length && isTree ? (
          <Button label={`Publish ${draftsAbove.length === 1 ? above : 'both'} too`} variant="primary" size="md" isLoading={busy} onClick={() => run(() => publishTree(kind, id, true), 'Published. Learners can see it now.')} />
        ) : null}
        {isDraft ? null : <Button label="Move to drafts" variant="secondary" size="md" isDisabled={busy} onClick={() => run(() => setLive(kind, id, false), 'Moved to drafts. Learners cannot see it now.', false)} />}
        {isDraft && draftsInside ? <Button label="Leave drafts out" variant="secondary" size="md" isDisabled={busy} onClick={() => run(() => setLive(kind, id, true), live)} /> : null}
        <a className="app-textlink" href={viewHref} target="_blank" rel="noopener">
          {isDraft || isHidden ? 'Preview' : 'Open page'}
        </a>
      </div>
      {isUnsaved && !isDraft ? <p>Save your changes to update what learners see.</p> : null}
      {!isDraft && !isHidden ? (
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
