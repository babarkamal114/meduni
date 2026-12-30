import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BuyCourse } from '@/components/dashboard/buy-course';
import { LinkButton } from '@/components/marketing/link-button';
import { MoreToRead } from '@/components/marketing/more-to-read';
import { Syllabus } from '@/components/marketing/syllabus';
import { JsonLd } from '@/components/seo/json-ld';
import { getUser } from '@/lib/auth/getUser';
import { coursePath, entryHref, getCatalogue, getCatalogueCourse, lessonCount } from '@/lib/data/catalogue';
import { enrolmentsOf } from '@/lib/data/enrolments';
import { checkoutPath, priceLabel, signInTo } from '@/lib/orders/paths';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';
import { breadcrumbs, courseSchema, describeCourse } from '@/lib/seo/schema';

interface CoursePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getCatalogueCourse(slug);
  if (!course) return { title: 'Course not found', robots: { index: false } };
  return genMetadata({ title: `${course.title}: ${course.pence ? '' : 'free '}course for medical students`, description: describeCourse(course), url: `/courses/${slug}`, hasOwnImage: true });
}

export default async function CoursePage({ params }: CoursePageProps): Promise<React.ReactElement> {
  const { slug } = await params;
  const [course, { courses }, user] = await Promise.all([getCatalogueCourse(slug), getCatalogue(), getUser()]);
  if (!course) notFound();
  const isOwned = !course.pence || (user ? (await enrolmentsOf(user.id)).some((entry) => entry.course_id === course.id) : false);
  const lessons = lessonCount(course.modules.flatMap((module) => module.lessons));
  const start = isOwned ? (
    <LinkButton href={entryHref(coursePath(slug), Boolean(user))} label={user ? 'Open this course' : 'Sign up to start'} />
  ) : user ? (
    <BuyCourse slug={slug} title={course.title} pence={course.pence} facts={[lessons, ...(course.hasCertificate ? ['A certificate when you pass the final quiz'] : []), 'Pay once, with no subscription']} />
  ) : (
    <>
      <LinkButton href={checkoutPath('course', slug)} label="Buy this course" />
      <p className="mu-ticket-note">
        You do not need an account first. Have one? <Link href={signInTo(`/courses/${slug}`)}>Sign in</Link>
      </p>
    </>
  );
  const others = courses.filter((item) => item.id !== course.id).slice(0, 2);
  return (
    <>
      <JsonLd data={[courseSchema(course), breadcrumbs([['Courses', '/courses'], [course.title, `/courses/${slug}`]])]} />
      <div className="mu-detail">
        <Link href="/courses" className="mu-back">
          All courses
        </Link>
        <div className="mu-detail-grid">
          <div>
            <h1>{course.title}</h1>
            {course.description ? <p className="mu-lead">{course.description}</p> : null}
            <h2>What you will learn</h2>
            <Syllabus course={course} isOpen />
          </div>
          <aside className="mu-ticket">
            <p className="mu-ticket-price">{priceLabel(course.pence)}</p>
            <dl>
              <dt>{course.modules.length === 1 ? 'Module' : 'Modules'}</dt>
              <dd>{course.modules.length}</dd>
              <dt>Lessons</dt>
              <dd>{course.lessons - course.quizzes}</dd>
              <dt>Quizzes</dt>
              <dd>{course.quizzes}</dd>
              {course.hasCertificate ? (
                <>
                  <dt>Certificate</dt>
                  <dd>When you pass the final quiz</dd>
                </>
              ) : null}
            </dl>
            <div className="mu-ticket-actions">{start}</div>
          </aside>
        </div>
      </div>
      <MoreToRead
        links={[
          ...others.map((item) => ({ href: `/courses/${item.slug}`, title: item.title })),
          { href: '/courses#case-studies', title: 'Case studies' },
          { href: '/webinars', title: 'Live webinars' },
        ]}
      />
    </>
  );
}
