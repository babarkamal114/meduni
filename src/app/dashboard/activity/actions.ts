'use server';

import { z } from 'zod';
import { requireUser } from '@/lib/auth/requireUser';
import { ACTIVITY_FILTERS, getActivity, type ActivityPage } from '@/lib/data/activity';

const request = z.object({
  filter: z.enum(ACTIVITY_FILTERS),
  cursor: z.object({ at: z.string().max(40).regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)$/), skip: z.number().int().min(0).max(500) }),
});

/** The next page of the signed-in learner's own activity, or null when it could not be read. */
export async function loadActivity(input: z.input<typeof request>): Promise<ActivityPage | null> {
  const user = await requireUser();
  const parsed = request.safeParse(input);
  if (!parsed.success) return null;
  try {
    return await getActivity(user.id, parsed.data);
  } catch {
    return null;
  }
}
