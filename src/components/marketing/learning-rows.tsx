import Link from 'next/link';
import { casePath, entryHref, type CatalogueCase, type CatalogueCourse } from '@/lib/data/catalogue';

const count = (value: number, one: string): string => `${value} ${value === 1 ? one : `${one}s`}`;

/** Courses as rows. Each one leads to its full outline on the courses page. */
export function CourseRows({ courses }: { courses: CatalogueCourse[] }): React.ReactElement {
  return (
    <ul className="mu-rows">
      {courses.map((course) => (
        <li key={course.id}>
          <p className="mu-row-date">
            <strong>{count(course.lessons - course.quizzes, 'lesson')}</strong>
            <span>{count(course.modules.length, 'module')}</span>
          </p>
          <div className="mu-row-main">
            <h3>
              <Link href={`/courses/${course.slug}`}>{course.title}</Link>
            </h3>
            {course.description ? <p>{course.description}</p> : null}
            <p className="mu-row-topics">{course.modules.slice(0, 4).map((module) => module.title).join(', ')}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Case studies as rows. Each one opens the case, after sign-up for anyone without an account. */
export function CaseRows({ cases, isSignedIn }: { cases: CatalogueCase[]; isSignedIn: boolean }): React.ReactElement {
  return (
    <ul className="mu-rows">
      {cases.map((item) => (
        <li key={item.id}>
          <p className="mu-row-date">{item.specialty || 'Case study'}</p>
          <div className="mu-row-main">
            <h3>
              <Link href={entryHref(casePath(item.id), isSignedIn)}>{item.title}</Link>
            </h3>
            {item.description ? <p>{item.description}</p> : null}
          </div>
          <p className="mu-row-price">
            {item.difficulty ? <strong>{item.difficulty[0].toUpperCase() + item.difficulty.slice(1)}</strong> : null}
            {item.time ? <span>{item.time}</span> : null}
          </p>
        </li>
      ))}
    </ul>
  );
}
