import type { AdminModule } from '@/lib/data/admin';

/** What people lose when something is deleted, or nothing when nobody is affected. */
export function ticketWarning(tickets: number): string | undefined {
  if (!tickets) return undefined;
  return `${tickets} ${tickets === 1 ? 'person holds a ticket and loses it, along with the replay' : 'people hold tickets and lose them, along with the replay'}. If it has not happened yet, we email them to say it is cancelled and that anyone who paid gets a full refund. You still have to make the refunds in Stripe. The Zoom meeting stays in your Zoom account.`;
}

export function moduleWarning({ certified, started }: Pick<AdminModule, 'certified' | 'started'>): string | undefined {
  if (certified) {
    return `Every lesson in it goes too. ${certified} ${certified === 1 ? 'person loses their certificate' : 'people lose their certificates'}, and shared certificate links stop working. Move it to drafts instead to keep them.`;
  }
  if (started) return `Every lesson in it goes too, and ${started} ${started === 1 ? 'person loses their progress' : 'people lose their progress'}.`;
  return undefined;
}

export function courseWarning({ modules, certified }: { modules: unknown[]; certified: number }): string | undefined {
  const lost = certified ? `${certified} ${certified === 1 ? 'person loses the certificate' : 'people lose the certificates'} they earned, and shared links to ${certified === 1 ? 'it' : 'them'} stop working. Move the course to drafts instead to keep them.` : '';
  const kept = modules.length ? `Its ${modules.length === 1 ? 'module is' : `${modules.length} modules are`} kept, but learners cannot see ${modules.length === 1 ? 'it' : 'them'} until you put ${modules.length === 1 ? 'it' : 'them'} in another course.` : '';
  return [lost, kept].filter(Boolean).join(' ') || undefined;
}

/** The offer to delete what a course holds, or nothing when it is empty. */
export function insideCourse({ modules, certified }: { modules: AdminModule[]; certified: number }): { label: string; consequence: string } | undefined {
  if (!modules.length) return undefined;
  const lessons = modules.reduce((sum, module) => sum + module.lessons.length, 0);
  const lost = certified || modules.some((module) => module.certified)
    ? ' Learners lose their progress and certificates, and shared certificate links stop working.'
    : modules.some((module) => module.started)
      ? ' Learners lose their progress.'
      : '';
  return {
    label: `Delete its ${modules.length === 1 ? 'module' : `${modules.length} modules`} and ${lessons === 1 ? 'lesson' : `${lessons} lessons`} too`,
    consequence: `The course goes with everything in it: ${modules.length} ${modules.length === 1 ? 'module' : 'modules'} and ${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}.${lost}`,
  };
}

/** Lessons in a module that are still drafts. */
export const draftLessons = ({ lessons }: Pick<AdminModule, 'lessons'>): number => lessons.filter((lesson) => lesson.isDraft).length;

export function scoreWarning(attempts: number): string | undefined {
  return attempts ? `${attempts} ${attempts === 1 ? 'person has' : 'people have'} a quiz score here. Their scores go too.` : undefined;
}
