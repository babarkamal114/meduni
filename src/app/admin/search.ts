'use server';

import type { SearchEntry } from '@/app/dashboard/actions/search';
import { listCases, listCourses, listMaterials, listModules, listPeople, listWebinars } from '@/lib/data/admin';

/** Everything an admin can jump to from search. */
export async function getAdminEntries(): Promise<SearchEntry[]> {
  const [{ courses }, webinars, modules, cases, materials, { people }] = await Promise.all([listCourses(), listWebinars(), listModules(), listCases(), listMaterials(), listPeople({})]);
  return [
    ...(courses ?? []).map((item) => ({ id: item.id, label: item.title, href: `/admin/courses/${item.id}`, group: 'Courses' })),
    ...webinars.map((item) => ({ id: item.id, label: item.title, href: `/admin/webinars/${item.id}/edit`, group: 'Webinars' })),
    ...modules.map((item) => ({ id: item.id, label: item.title, href: `/admin/learning/modules/${item.id}/edit`, group: 'Modules' })),
    ...modules.flatMap((item) =>
      item.lessons.map((lesson) => ({ id: lesson.id, label: lesson.title, href: `/admin/learning/modules/${item.id}/lessons/${lesson.id}/edit`, group: 'Lessons' }))
    ),
    ...cases.map((item) => ({ id: item.id, label: item.title, href: `/admin/learning/case-studies/${item.id}/edit`, group: 'Case studies' })),
    ...materials.map((item) => ({ id: item.id, label: item.title, href: `/admin/content/${item.id}/edit`, group: 'Materials' })),
    ...people.map((person) => ({ id: person.id, label: person.full_name?.trim() || person.email, href: `/admin/people/${person.id}`, group: 'Newest people' })),
  ];
}
