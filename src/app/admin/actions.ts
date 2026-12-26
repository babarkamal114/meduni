'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { setDraft } from '@/lib/data/drafts';
import { createNotification, type NotificationType } from '@/lib/data/notifications';
import { sendMarketingEmailToAll } from '@/lib/email/send-marketing-email';
import { createAdminClient } from '@/lib/supabase/admin';
import type { AdminActionResult } from '@/types/actions';

export type AdminKind = 'course' | 'webinar' | 'module' | 'lesson' | 'case' | 'material';

const TABLES: Record<AdminKind, string> = {
  course: 'learning_courses',
  webinar: 'webinars',
  module: 'learning_modules',
  lesson: 'learning_lessons',
  case: 'learning_case_studies',
  material: 'learning_content_items',
};

const refresh = (): void => revalidatePath('/', 'layout');
const isKind = (kind: string): kind is AdminKind => Object.hasOwn(TABLES, kind);
const FAILED = 'That did not work. Check your connection and try again.';

export async function setLive(kind: AdminKind, id: string, live: boolean): Promise<AdminActionResult> {
  await requireAdmin();
  if (!isKind(kind)) return { success: false, error: FAILED };
  const { error } = await setDraft([id], !live);
  if (error) return { success: false, error: FAILED };
  refresh();
  return { success: true };
}

export async function reorder(kind: AdminKind, ids: string[]): Promise<AdminActionResult> {
  await requireAdmin();
  if (!isKind(kind) || kind === 'webinar' || ids.length > 500) return { success: false, error: FAILED };
  const db = createAdminClient() as any;
  const results = await Promise.all(ids.map((id, index) => db.from(TABLES[kind]).update({ sort_order: index }).eq('id', id)));
  refresh();
  return results.some((result) => result.error) ? { success: false, error: 'The new order could not be saved.' } : { success: true };
}

export async function deleteItem(kind: AdminKind, id: string): Promise<AdminActionResult> {
  await requireAdmin();
  if (!isKind(kind) || !id) return { success: false, error: FAILED };
  const { error } = await (createAdminClient() as any).from(TABLES[kind]).delete().eq('id', id);
  if (error) return { success: false, error: 'It could not be deleted. Try again.' };
  await setDraft([id], false);
  refresh();
  return { success: true };
}

const ANNOUNCE: Record<AdminKind, { type: NotificationType; word: string; email: 'webinar' | 'course' | 'module' | 'lesson' | 'content' | 'case study'; cta: string }> = {
  course: { type: 'module', word: 'New course', email: 'course', cta: 'Start the course' },
  webinar: { type: 'webinar', word: 'New webinar', email: 'webinar', cta: 'View webinar' },
  module: { type: 'module', word: 'New module', email: 'module', cta: 'Start learning' },
  lesson: { type: 'lesson', word: 'New lesson', email: 'lesson', cta: 'Open lesson' },
  case: { type: 'case_study', word: 'New case study', email: 'case study', cta: 'Open case study' },
  material: { type: 'content', word: 'New this week', email: 'content', cta: 'Open' },
};

async function learnerLink(kind: AdminKind, id: string): Promise<{ title: string; link: string } | null> {
  const db = createAdminClient() as any;
  const { data: row } = await db.from(TABLES[kind]).select('*').eq('id', id).maybeSingle();
  if (!row) return null;
  if (kind === 'webinar') return { title: row.title, link: `/dashboard/webinars/${row.slug}` };
  if (kind === 'course') return { title: row.title, link: `/dashboard/learning/course/${row.slug}` };
  if (kind === 'module') return { title: row.title, link: `/dashboard/learning/module/${row.slug}` };
  if (kind === 'case') return { title: row.title, link: `/dashboard/learning/case-study/${id}` };
  if (kind === 'material') return { title: row.title, link: `/dashboard/learning/content/${id}` };
  const { data: parent } = await db.from('learning_modules').select('slug').eq('id', row.module_id).maybeSingle();
  return parent ? { title: row.title, link: `/dashboard/learning/module/${parent.slug}/lesson/${id}` } : null;
}

/** Tells learners about something. Only ever runs when an admin asks for it. */
export async function tellLearners(kind: AdminKind, id: string, byEmail: boolean): Promise<AdminActionResult> {
  await requireAdmin();
  if (!isKind(kind)) return { success: false, error: FAILED };
  const item = await learnerLink(kind, id);
  if (!item) return { success: false, error: 'That item no longer exists.' };
  const words = ANNOUNCE[kind];
  const { error } = await createNotification({ type: words.type, title: `${words.word}: ${item.title}`, link: item.link, reference_id: id });
  if (error) return { success: false, error: 'The notification could not be sent. Nobody has been told.' };
  refresh();
  if (!byEmail) return { success: true };
  const { sent, failed } = await sendMarketingEmailToAll({ contentType: words.email, contentTitle: item.title, ctaUrl: item.link, ctaLabel: words.cta });
  return failed
    ? { success: true, notice: `The notification went out, but some emails failed. ${sent} were sent. Check your Resend account.` }
    : { success: true, notice: `Notification sent, and ${sent} ${sent === 1 ? 'person was' : 'people were'} emailed.` };
}

const BUCKET = 'learning-files';
const MB = 1024 * 1024;
const FILES: Record<string, { ending: string; max: number }> = {
  'application/pdf': { ending: 'pdf', max: 50 * MB },
  'image/jpeg': { ending: 'jpg', max: 10 * MB },
  'image/png': { ending: 'png', max: 10 * MB },
  'image/webp': { ending: 'webp', max: 10 * MB },
  'image/gif': { ending: 'gif', max: 10 * MB },
  'video/mp4': { ending: 'mp4', max: 1000 * MB },
  'video/webm': { ending: 'webm', max: 1000 * MB },
};

export type UploadTicket = { success: true; bucket: string; path: string; token: string; publicUrl: string } | { success: false; error: string };

/** Gives the browser a one-time address to send a file straight to Supabase storage. */
export async function createUpload(type: string, size: number): Promise<UploadTicket> {
  await requireAdmin();
  const kind = FILES[type];
  if (!kind) return { success: false, error: 'Use a PDF, a JPG, PNG, WebP or GIF picture, or an MP4 or WebM video.' };
  if (size > kind.max) return { success: false, error: `That file is too big. The limit is ${kind.max / MB} MB.` };
  const { storage } = createAdminClient();
  const path = `${randomUUID()}.${kind.ending}`;
  let signed = await storage.from(BUCKET).createSignedUploadUrl(path);
  if (signed.error) {
    // First upload on this project: the folder does not exist yet.
    await storage.createBucket(BUCKET, { public: true });
    signed = await storage.from(BUCKET).createSignedUploadUrl(path);
  }
  if (signed.error || !signed.data) return { success: false, error: 'Supabase storage is not ready. Paste a link instead, or check Storage in Supabase.' };
  return { success: true, bucket: BUCKET, path, token: signed.data.token, publicUrl: storage.from(BUCKET).getPublicUrl(path).data.publicUrl };
}
