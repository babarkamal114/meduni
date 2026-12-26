'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useToast } from '@astryxdesign/core/Toast';
import { duplicateWebinar, getHostLink } from '@/app/admin/webinars/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import { formatLength, formatPrice } from '@/components/marketing/webinar-format';
import { ticketWarning } from '@/lib/admin/warnings';
import type { AdminWebinar } from '@/lib/data/admin';
import { ukDate } from '@/lib/utils/uk-time';
import { ItemMenu } from './item-menu';

type View = 'upcoming' | 'past' | 'draft';
const VIEW_OF: Record<AdminWebinar['stage'], View> = { upcoming: 'upcoming', past: 'past', replay: 'past', draft: 'draft' };
const EMPTY: Record<View, string> = {
  upcoming: 'Nothing coming up. Add a webinar, or publish one from your drafts.',
  past: 'Finished webinars will be listed here, ready for a replay link.',
  draft: 'No drafts. New webinars start here until you publish them.',
};

export function useHostLink(): (id: string) => Promise<void> {
  const toast = useToast();
  return async (id) => {
    // Open the tab straight away: browsers block one that opens after a wait.
    const tab = window.open('', '_blank');
    const result = await getHostLink(id).catch(() => ({ error: 'Zoom could not be reached. Try again.' }));
    if ('url' in result && tab) {
      tab.opener = null;
      tab.location.href = result.url;
      return;
    }
    tab?.close();
    toast({ body: 'error' in result ? result.error : 'Allow pop-ups for this site, then try again.', type: 'error' });
  };
}

function WebinarRow({ webinar }: { webinar: AdminWebinar }): React.ReactElement {
  const startMeeting = useHostLink();
  const { id, title, scheduledAt, tickets, isDraft, issues } = webinar;
  const edit = `/admin/webinars/${id}/edit`;
  return (
    <li>
      <p className="app-day">
        {scheduledAt ? (
          <>
            <strong>{ukDate(scheduledAt, { day: 'numeric' })}</strong>
            {ukDate(scheduledAt, { month: 'short' })}
            <small>{ukDate(scheduledAt, { year: 'numeric' })}</small>
          </>
        ) : (
          <small>No date</small>
        )}
      </p>
      <div>
        <h2>
          <Link href={edit}>{title}</Link>
        </h2>
        <p>{[webinar.expert, webinar.discipline].filter(Boolean).join(', ')}</p>
        <p>
          {[
            scheduledAt ? `${ukDate(scheduledAt, { weekday: 'long' })} ${new Date(scheduledAt).toLocaleTimeString('en-GB', { timeZone: 'Europe/London', hour: '2-digit', minute: '2-digit' })}` : '',
            formatLength(webinar.duration || 'TBA'),
            formatPrice(webinar.price),
          ]
            .filter(Boolean)
            .join(', ')}
        </p>
        {issues.length ? (
          <ul className="adm-issues">
            {issues.map((issue) => (
              <li key={issue}>
                <AppIcon name="warning" size={18} />
                <Link href={`${edit}${issue.includes('replay') ? '#replay' : issue.includes('joining') ? '#joining' : '#date'}`}>{issue}</Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <Link className="adm-count" href={`/admin/webinars/${id}/attendees`}>
        <strong>{tickets.toLocaleString('en-GB')}</strong>
        {tickets === 1 ? 'ticket' : 'tickets'}
      </Link>
      <ItemMenu
        kind="webinar"
        id={id}
        title={title}
        isDraft={isDraft}
        viewHref={`/dashboard/webinars/${webinar.slug}`}
        consequence={ticketWarning(tickets)}
        duplicate={() => duplicateWebinar(id)}
        duplicatedHref={(copy) => `/admin/webinars/${copy}/edit`}
        extra={[
          { label: 'Edit', href: edit },
          { label: 'See attendees', href: `/admin/webinars/${id}/attendees` },
          ...(webinar.stage === 'upcoming' && /zoom\.us\/j\//.test(webinar.joinUrl) ? [{ label: 'Start in Zoom', onClick: () => void startMeeting(id) }] : []),
        ]}
      />
    </li>
  );
}

export function WebinarList({ webinars, initialView }: { webinars: AdminWebinar[]; initialView: View }): React.ReactElement {
  const [view, setView] = useState<View>(initialView);
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const words = query.trim().toLowerCase();
    const found = webinars.filter((item) => !words || `${item.title} ${item.expert} ${item.discipline}`.toLowerCase().includes(words));
    const at = (item: AdminWebinar): number => (item.scheduledAt ? new Date(item.scheduledAt).getTime() : Infinity);
    const pick = (name: View): AdminWebinar[] => found.filter((item) => VIEW_OF[item.stage] === name);
    return {
      upcoming: pick('upcoming').sort((a, b) => at(a) - at(b)),
      past: pick('past').sort((a, b) => at(b) - at(a)),
      draft: pick('draft').sort((a, b) => at(a) - at(b)),
    };
  }, [webinars, query]);

  return (
    <>
      <div className="app-filters">
        <SegmentedControl
          label="Show"
          value={view}
          onChange={(value) => {
            setView(value as View);
            window.history.replaceState(null, '', value === 'upcoming' ? '/admin/webinars' : `/admin/webinars?show=${value}`);
          }}
        >
          <SegmentedControlItem value="upcoming" label={`Coming up (${groups.upcoming.length})`} />
          <SegmentedControlItem value="past" label={`Past (${groups.past.length})`} />
          <SegmentedControlItem value="draft" label={`Drafts (${groups.draft.length})`} />
        </SegmentedControl>
        <TextInput label="Search webinars" isLabelHidden type="search" placeholder="Title, speaker or subject" value={query} onChange={setQuery} hasClear width="260px" />
      </div>
      {groups[view].length ? (
        <ul className="app-sessions adm-sessions">
          {groups[view].map((webinar) => (
            <WebinarRow key={webinar.id} webinar={webinar} />
          ))}
        </ul>
      ) : (
        <p className="app-quiet">{query ? `Nothing here matches “${query}”.` : EMPTY[view]}</p>
      )}
    </>
  );
}
