'use server';

import { randomUUID } from 'crypto';
import { revalidatePath } from 'next/cache';
import { nextPosition, saveError } from '@/lib/admin/slugs';
import { requireAdmin } from '@/lib/auth/requireAdmin';
import { setDraft } from '@/lib/data/drafts';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatZodFieldErrors, materialSchema, questionError, type MaterialInput } from '@/lib/validations/admin';
import type { AdminActionResult } from '@/types/actions';

export async function saveMaterial(id: string | null, input: MaterialInput): Promise<AdminActionResult> {
  await requireAdmin();
  const parsed = materialSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: questionError(parsed.error) ?? 'Some details need fixing.', fieldErrors: formatZodFieldErrors(parsed.error) };
  }
  const values = parsed.data;
  if (values.type === 'quiz' && values.questions.length === 0) return { success: false, error: 'Add at least one question.' };
  const row = {
    type: values.type,
    title: values.title,
    description: values.description || null,
    meta: values.meta || null,
    estimated_time: values.estimatedTime || null,
    download_url: values.type === 'pdf' ? values.fileUrl || null : null,
    video_url: values.type === 'video' ? values.fileUrl || null : null,
    quiz_questions: values.type === 'quiz' ? values.questions : null,
  };
  const db = createAdminClient() as any;
  if (id) {
    const { error } = await db.from('learning_content_items').update(row).eq('id', id);
    if (error) return saveError(error);
    revalidatePath('/', 'layout');
    return { success: true, id };
  }
  const newId = randomUUID();
  const hidden = await setDraft([newId], true);
  if (hidden.error) return saveError({ message: hidden.error });
  const { error } = await db.from('learning_content_items').insert({ id: newId, ...row, sort_order: await nextPosition('learning_content_items') });
  if (error) {
    await setDraft([newId], false);
    return saveError(error);
  }
  revalidatePath('/', 'layout');
  return { success: true, id: newId };
}
