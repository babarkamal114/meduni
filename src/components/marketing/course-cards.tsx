import Link from 'next/link';
import { courseMinutes, type CatalogueCourse } from '@/lib/data/catalogue';
import { priceLabel } from '@/lib/orders/paths';
import { roughTime } from '@/lib/utils/duration';
import { shorten } from '@/lib/utils/shorten';
import { LinkButton } from './link-button';

const count = (value: number, one: string, many = `${one}s`): string => `${value} ${value === 1 ? one : many}`;

/** The whole course as one trace: a line for each lesson, a beat for each quiz, a gap between modules. */
function CourseTrace({ course }: { course: CatalogueCourse }): React.ReactElement {
  const step = 10;
  const base = 38;
  let x = 0;
  let path = `M0 ${base}`;
  course.modules.forEach((module, index) => {
    if (index) path += `H${(x += step * 1.4)}`;
    module.lessons.forEach((lesson) => {
      path += lesson.kind === 'quiz' ? `H${x + 2}L${x + 4.5} 4L${x + 8} 50L${x + 10} ${base}` : `H${x + 3}V${base - 9}H${x + 7}V${base}`;
      x += lesson.kind === 'quiz' ? step + 2 : step;
      path += `H${x}`;
    });
  });
  return (
    <svg className="mu-course-trace" viewBox={`0 0 ${x || 1} 54`} preserveAspectRatio="none" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

const SHOWN = 3;

export function CourseCards({ courses }: { courses: CatalogueCourse[] }): React.ReactElement {
  return (
    <ul className="mu-course-cards">
      {courses.map((course) => {
        const minutes = courseMinutes(course);
        const more = course.modules.length - SHOWN;
        return (
          <li key={course.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {course.coverUrl ? <img src={course.coverUrl} alt="" loading="lazy" /> : <CourseTrace course={course} />}
            <div>
              <h3>
                <Link href={`/courses/${course.slug}`}>{course.title}</Link>
              </h3>
              <p className="mu-course-facts">
                {[count(course.lessons - course.quizzes, 'lesson'), course.quizzes && count(course.quizzes, 'quiz', 'quizzes'), minutes && roughTime(minutes)].filter(Boolean).join(', ')}
              </p>
              {course.description ? <p>{shorten(course.description, 150) ?? course.description}</p> : null}
              <ol>
                {course.modules.slice(0, SHOWN).map((module) => (
                  <li key={module.id}>{module.title}</li>
                ))}
              </ol>
              {more > 0 ? <p className="mu-course-more">and {count(more, 'more module')}</p> : null}
            </div>
            <footer>
              <LinkButton href={`/courses/${course.slug}`} label="See the course" name={`See the course: ${course.title}`} variant="secondary" size="md" />
              <strong>{priceLabel(course.pence)}</strong>
            </footer>
          </li>
        );
      })}
    </ul>
  );
}
