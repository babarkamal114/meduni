'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Popover } from '@astryxdesign/core/Popover';
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '@/app/dashboard/actions/notifications';
import type { NotificationWithRead } from '@/lib/data/notifications';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import { AppIcon, type AppIconName } from './app-icon';

const ICONS: Record<NotificationWithRead['type'], AppIconName> = {
  webinar: 'webinars',
  module: 'learning',
  lesson: 'learning',
  content: 'pdf',
  case_study: 'case',
};

function ago(time: string): string {
  const minutes = Math.floor((Date.now() - new Date(time).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}

export function NotificationBell({ userId }: { userId: string | null }): React.ReactElement {
  const router = useRouter();
  const [items, setItems] = useState<NotificationWithRead[] | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      setItems(await getNotifications());
    } catch {
      setItems((now) => now ?? []);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    if (!userId) return;
    const supabase = createBrowserSupabaseClient();
    const channel = supabase
      .channel('notifications-live')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => void load())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, load]);

  const unread = (items ?? []).filter((item) => !item.read_at).length;
  const markRead = (ids: string[]): void =>
    setItems((now) => (now ?? []).map((item) => (ids.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item)));

  return (
    <Popover
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      label="Notifications"
      alignment="end"
      width={380}
      padding={0}
      content={
        <div className="app-notes">
          <div>
            <h2>Notifications</h2>
            {unread > 0 ? (
              <button
                type="button"
                onClick={() => {
                  markRead((items ?? []).map((item) => item.id));
                  void markAllNotificationsRead().then((result) => (result.error ? load() : undefined));
                }}
              >
                Mark all as read
              </button>
            ) : null}
          </div>
          {items === null ? (
            <p>Loading</p>
          ) : items.length === 0 ? (
            <p>Nothing new this week. We will tell you when a webinar or lesson is added.</p>
          ) : (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={item.read_at ? '' : 'is-unread'}
                    onClick={() => {
                      markRead([item.id]);
                      void markNotificationRead(item.id);
                      setIsOpen(false);
                      router.push(item.link);
                    }}
                  >
                    <AppIcon name={ICONS[item.type] ?? 'bell'} />
                    <span>
                      {item.title}
                      <small>{ago(item.created_at)}</small>
                    </span>
                    {item.read_at ? null : <i aria-label="Unread" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    >
      <button type="button" className="app-round" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
        <AppIcon name="bell" />
        {unread > 0 ? <b aria-hidden="true">{unread > 9 ? '9+' : unread}</b> : null}
      </button>
    </Popover>
  );
}
