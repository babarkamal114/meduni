'use server';

import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { getAdminCourse, getAdminModule, getWebinar, listModules } from '@/lib/data/admin';
import { setDraft } from '@/lib/data/drafts';
import { listEnrolments } from '@/lib/data/enrolments';
import { priceLabel } from '@/lib/orders/paths';
import { createNotification, type NotificationType } from '@/lib/data/notifications';
import { readHolders, sendCancelled, sendNews } from '@/lib/email/workflows';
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

/** Why something cannot go live yet, or null when it can. */
async function notReady(kind: AdminKind, id: string): Promise<string | null> {
  if (kind === 'lesson') {
    const issue = (await listModules()).flatMap((module) => module.lessons).find((lesson) => lesson.id === id)?.issues[0];
    return issue ? `Finish this lesson first. ${issue}.` : null;
  }
  if (kind !== 'module' && kind !== 'course') return null;
  const lessons = kind === 'module' ? (await getAdminModule(id))?.lessons : (await getAdminCourse(id))?.modules.flatMap((module) => (module.isDraft ? [] : module.lessons));
  return lessons?.some((lesson) => !lesson.isDraft) ? null : `Learners would open an empty ${kind}. Publish at least one of its lessons as well.`;
}

export async function setLive(kind: AdminKind, id: string, live: boolean): Promise<AdminActionResult> {
  await requireAdmin();
  if (!isKind(kind)) return { success: false, error: FAILED };
  const problem = live ? await notReady(kind, id) : null;
  if (problem) return { success: false, error: problem };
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
  if (kind === 'course' && (await listEnrolments(id)).some((entry) => entry.stripe_payment_intent_id)) {
    return { success: false, error: 'People have paid for this course, so it cannot be deleted. Move it to drafts instead. They keep it, and nobody new can buy it.' };
  }
  // Read who has a ticket first, because deleting the webinar deletes the tickets too.
  const webinar = kind === 'webinar' ? await getWebinar(id) : null;
  const isAhead = webinar && webinar.status !== 'recorded' && (!webinar.scheduledAt || new Date(webinar.scheduledAt).getTime() > Date.now());
  const holders = isAhead ? await readHolders(id) : [];
  const { error } = await (createAdminClient() as any).from(TABLES[kind]).delete().eq('id', id);
  if (error) return { success: false, error: 'It could not be deleted. Try again.' };
  if (webinar && holders.length) after(() => sendCancelled(webinar, holders));
  await setDraft([id], false);
  refresh();
  return { success: true };
}

const ANNOUNCE: Record<AdminKind, { type: NotificationType; word: string; email: 'webinar' | 'course' | 'module' | 'lesson' | 'content' | 'case study'; cta: string }> = {
  course: { type: 'module', word: 'New course', email: 'course', cta: 'See the course' },
  webinar: { type: 'webinar', word: 'New webinar', email: 'webinar', cta: 'View webinar' },
  module: { type: 'module', word: 'New module', email: 'module', cta: 'Start learning' },
  lesson: { type: 'lesson', word: 'New lesson', email: 'lesson', cta: 'Open lesson' },
  case: { type: 'case_study', word: 'New case study', email: 'case study', cta: 'Open case study' },
  material: { type: 'content', word: 'New this week', email: 'content', cta: 'Open' },
};

async function learnerLink(kind: AdminKind, id: string): Promise<{ title: string; link: string; description?: string } | null> {
  const db = createAdminClient() as any;
  const { data: row } = await db.from(TABLES[kind]).select('*').eq('id', id).maybeSingle();
  if (!row) return null;
  if (kind === 'webinar') return { title: row.title, link: `/dashboard/webinars/${row.slug}` };
  if (kind === 'course') return { title: row.title, link: `/dashboard/learning/course/${row.slug}`, description: row.price_pence ? `${priceLabel(row.price_pence)}, paid once.` : 'Free with your account.' };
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
  const { sent, failed } = await sendNews({ kind: words.email, title: item.title, description: item.description, link: item.link, label: words.cta });
  return failed
    ? { success: true, notice: `The notification went out, but some emails failed. ${sent} were sent. Look at Emails for the reason.` }
    : { success: true, notice: `Notification sent, and ${sent} ${sent === 1 ? 'person was' : 'people were'} emailed.` };
}
