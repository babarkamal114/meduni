'use server';

import { revalidatePath } from 'next/cache';
import { getUser } from '@/lib/auth/getUser';
import {
  getWeeklyNotificationsForUser,
  markNotificationRead as markReadDb,
  type NotificationWithRead,
} from '@/lib/data/notifications';

export async function getNotifications(): Promise<NotificationWithRead[]> {
  const user = await getUser();
  if (!user?.id) return [];
  return getWeeklyNotificationsForUser(user.id);
}

export async function markAllNotificationsRead(): Promise<{ error?: string }> {
  const user = await getUser();
  if (!user?.id) return { error: 'Unauthorized' };
  const unread = (await getWeeklyNotificationsForUser(user.id)).filter((item) => !item.read_at);
  const results = await Promise.all(unread.map((item) => markReadDb(user.id, item.id)));
  const failed = results.find((result) => result.error);
  return failed?.error ? { error: failed.error } : {};
}

export async function markNotificationRead(notificationId: string): Promise<{ error?: string }> {
  const user = await getUser();
  if (!user?.id) return { error: 'Unauthorized' };
  const { error } = await markReadDb(user.id, notificationId);
  if (error) return { error };
  revalidatePath('/dashboard');
  return {};
}
