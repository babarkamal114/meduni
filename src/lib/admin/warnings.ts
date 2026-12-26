import type { AdminModule } from '@/lib/data/admin';

/** What people lose when something is deleted, or nothing when nobody is affected. */
export function ticketWarning(tickets: number): string | undefined {
  if (!tickets) return undefined;
  return `${tickets} ${tickets === 1 ? 'person holds a ticket and loses it, along with the replay' : 'people hold tickets and lose them, along with the replay'}. This does not refund anyone, so do that in Stripe first. The Zoom meeting stays in your Zoom account.`;
}

export function moduleWarning({ certified, started }: Pick<AdminModule, 'certified' | 'started'>): string | undefined {
  if (certified) {
    return `Every lesson in it goes too. ${certified} ${certified === 1 ? 'person loses their certificate' : 'people lose their certificates'}, and shared certificate links stop working. Move it to drafts instead to keep them.`;
  }
  if (started) return `Every lesson in it goes too, and ${started} ${started === 1 ? 'person loses their progress' : 'people lose their progress'}.`;
  return undefined;
}

export function courseWarning({ modules }: { modules: unknown[] }): string | undefined {
  return modules.length ? `Its ${modules.length === 1 ? 'module is' : `${modules.length} modules are`} kept, but learners cannot see ${modules.length === 1 ? 'it' : 'them'} until you put ${modules.length === 1 ? 'it' : 'them'} in another course.` : undefined;
}

export function scoreWarning(attempts: number): string | undefined {
  return attempts ? `${attempts} ${attempts === 1 ? 'person has' : 'people have'} a quiz score here. Their scores go too.` : undefined;
}
