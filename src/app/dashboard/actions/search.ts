'use server';

import { getUser } from '@/lib/auth/getUser';
import { getLearnerSnapshot } from '@/lib/data/learner';

export interface SearchEntry {
  id: string;
  label: string;
  href: string;
  group: string;
}

/** Everything a learner can jump to from search. */
export async function getSearchEntries(): Promise<SearchEntry[]> {
  const user = await getUser();
  if (!user) return [];
  const { courses, modules, cases, materials, webinars } = await getLearnerSnapshot(user.id);
  return [
    ...courses.map((c) => ({ id: c.id, label: c.title, href: `/dashboard/learning/course/${c.slug}`, group: 'Courses' })),
    ...modules.map((m) => ({ id: m.id, label: m.title, href: `/dashboard/learning/module/${m.slug}`, group: 'Modules' })),
    ...modules.flatMap((m) =>
      m.lessons.filter((l) => !l.locked).map((l) => ({ id: l.id, label: l.title, href: `/dashboard/learning/module/${m.slug}/lesson/${l.id}`, group: 'Lessons' }))
    ),
    ...cases.map((c) => ({ id: c.id, label: c.title, href: `/dashboard/learning/case-study/${c.id}`, group: 'Case studies' })),
    ...materials.map((m) => ({ id: m.id, label: m.title, href: `/dashboard/learning/content/${m.id}`, group: 'Weekly materials' })),
    ...webinars.map((w) => ({ id: w.id, label: w.title, href: `/dashboard/webinars/${w.slug}`, group: 'Webinars' })),
  ];
}
