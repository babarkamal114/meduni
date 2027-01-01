import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Attendees } from '@/components/admin/attendees';
import { PageHead } from '@/components/dashboard/page-head';
import { getAdminCourse, listCourseLearners } from '@/lib/data/admin';
import { priceLabel } from '@/lib/orders/paths';

export const metadata: Metadata = { title: 'People on this course' };

export default async function CourseLearnersPage({ params }: { params: Promise<{ id: string }> }): Promise<React.ReactElement> {
  const { id } = await params;
  const course = await getAdminCourse(id);
  if (!course) notFound();
  const people = await listCourseLearners(id);
  return (
    <div className="app-page">
      <PageHead
        title={`${people.length.toLocaleString('en-GB')} ${people.length === 1 ? 'person has' : 'people have'} this course`}
        text={[course.title, priceLabel(course.pence), people.length ? `${course.sold} paid, ${course.given} free` : ''].filter(Boolean).join(', ')}
        back={{ href: `/admin/courses/${id}`, label: course.title }}
      />
      {course.pence ? null : <p className="app-notice">This course is free now, so anyone with an account can open it. This list is kept as a record.</p>}
      <Attendees kind="course" id={id} isDraft={course.isDraft} attendees={people} />
    </div>
  );
}
