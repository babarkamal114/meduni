import type { Metadata } from 'next';
import Link from 'next/link';
import { CaseRows } from '@/components/marketing/learning-rows';
import { LinkButton } from '@/components/marketing/link-button';
import { Syllabus } from '@/components/marketing/syllabus';
import { JsonLd } from '@/components/seo/json-ld';
import { courseList } from '@/lib/seo/schema';
import { PageIntro } from '@/components/marketing/page-intro';
import { getUser } from '@/lib/auth/getUser';
import { enrolmentsOf } from '@/lib/data/enrolments';
import { priceLabel } from '@/lib/orders/paths';
import { costLine, coursePath, entryHref, getCatalogue } from '@/lib/data/catalogue';
import { generateMetadata as genMetadata } from '@/lib/seo/metadata';

export async function generateMetadata(): Promise<Metadata> {
  const allFree = !(await getCatalogue()).courses.some((course) => course.pence);
  return genMetadata({
    title: `${allFree ? 'Free clinical courses' : 'Clinical courses'} and case studies for medical students`,
    description: `Learn clinical medicine at your own pace: ${allFree ? 'free courses' : 'courses'} with quizzes and certificates, and ${allFree ? '' : 'free '}patient cases where you choose what to do next.`,
    type: 'website',
    url: '/courses',
  });
}

export default async function CoursesPage(): Promise<React.ReactElement> {
  const [{ courses, cases }, user] = await Promise.all([getCatalogue(), getUser()]);
  const isSignedIn = Boolean(user);
  const owned = new Set(user ? (await enrolmentsOf(user.id)).map((entry) => entry.course_id) : []);

  return (
    <>
      {courses.length ? <JsonLd data={courseList(courses)} /> : null}
      <PageIntro
        title="Courses and case studies"
        lead={`Learn at your own pace, one lesson at a time${courses.some((course) => course.hasCertificate) ? ', and earn a certificate at the end' : ''}.${courses.length ? ` ${costLine(courses)}` : ''}`}
        plate="lungs"
      >
        {isSignedIn ? (
          <LinkButton href="/dashboard/learning" label="Go to my learning" />
        ) : (
          <>
            <LinkButton href={entryHref('/dashboard/learning', false)} label="Create a free account" />
            <LinkButton href={`/sign-in?redirect=${encodeURIComponent('/dashboard/learning')}`} label="Sign in" variant="secondary" />
          </>
        )}
      </PageIntro>

      <section className="mu-section is-first" id="courses">
        <h2>Courses</h2>
        {courses.length ? (
          <div className="mu-courses">
            {courses.map((course) => (
              <article key={course.id} id={course.slug}>
                <div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {course.coverUrl ? <img src={course.coverUrl} alt="" loading="lazy" /> : null}
                  <h3>
                    <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                  </h3>
                  {course.description ? <p>{course.description}</p> : null}
                  <dl>
                    <div>
                      <dt>{course.modules.length === 1 ? 'Module' : 'Modules'}</dt>
                      <dd>{course.modules.length}</dd>
                    </div>
                    <div>
                      <dt>{course.lessons - course.quizzes === 1 ? 'Lesson' : 'Lessons'}</dt>
                      <dd>{course.lessons - course.quizzes}</dd>
                    </div>
                    <div>
                      <dt>{course.quizzes === 1 ? 'Quiz' : 'Quizzes'}</dt>
                      <dd>{course.quizzes}</dd>
                    </div>
                  </dl>
                  <p className="mu-course-price">{priceLabel(course.pence)}</p>
                  {course.pence && !owned.has(course.id) ? (
                    <LinkButton href={`/courses/${course.slug}`} label="See the course" name={`See the course: ${course.title}`} />
                  ) : (
                    <LinkButton href={entryHref(coursePath(course.slug), isSignedIn)} label={isSignedIn ? 'Open this course' : 'Sign up to start'} />
                  )}
                </div>
                <Syllabus course={course} />
              </article>
            ))}
          </div>
        ) : (
          <div className="mu-empty">
            <p>The first courses are being written. Join a live webinar while you wait.</p>
            <LinkButton href="/webinars" label="See webinars" variant="secondary" />
          </div>
        )}
      </section>

      {cases.length ? (
        <section className="mu-section mu-split" id="case-studies">
          <div>
            <h2>Case studies</h2>
            <p>One patient at a time. Choose what to do next, see what happens, then check yourself with a quiz.</p>
          </div>
          <CaseRows cases={cases} isSignedIn={isSignedIn} />
        </section>
      ) : null}
    </>
  );
}
