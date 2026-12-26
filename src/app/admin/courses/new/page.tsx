import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CourseForm } from '@/components/admin/course-form';
import { PageHead } from '@/components/dashboard/page-head';
import { listCourses } from '@/lib/data/admin';

export const metadata: Metadata = { title: 'New course' };

export default async function NewCoursePage(): Promise<React.ReactElement> {
  // Without the table there is nowhere to save it. The courses page explains what to do.
  if (!(await listCourses()).courses) redirect('/admin/courses');
  return (
    <div className="app-page is-narrow">
      <PageHead title="New course" text="Name it first. You add modules and lessons next." back={{ href: '/admin/courses', label: 'Courses' }} />
      <CourseForm />
    </div>
  );
}
