import { buyersCsv } from '@/lib/admin/buyers-csv';
import { getUser } from '@/lib/auth/getUser';
import { getAdminCourse, listCourseLearners } from '@/lib/data/admin';

const missing = (): Response => Response.json({ error: 'Not found' }, { status: 404 });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if ((await getUser())?.role !== 'admin') return missing();
  const { id } = await params;
  const item = await getAdminCourse(id);
  return item ? buyersCsv(await listCourseLearners(id), `${item.slug}-buyers`, ['Order', 'Date']) : missing();
}
