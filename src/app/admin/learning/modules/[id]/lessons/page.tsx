import { redirect } from 'next/navigation';

/** Lessons now live on the module page. This keeps old links working. */
export default async function LessonsPage({ params }: { params: Promise<{ id: string }> }): Promise<never> {
  redirect(`/admin/learning/modules/${(await params).id}/edit`);
}
