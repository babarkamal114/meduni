import { redirect } from 'next/navigation';

/** Modules are now added and ordered inside their course. */
export default function Page(): never {
  redirect('/admin/courses');
}
