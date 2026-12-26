import { AppIcon } from '@/components/dashboard/app-icon';
import { lessonCount, type CatalogueCourse } from '@/lib/data/catalogue';

const ICONS = { video: 'video', quiz: 'quiz', reading: 'learning' } as const;
const KINDS = { video: 'Video', quiz: 'Quiz', reading: 'Reading' };

/** The outline of a course, one module at a time. */
export function Syllabus({ course, isOpen = false }: { course: CatalogueCourse; isOpen?: boolean }): React.ReactElement {
  return (
    <div className="mu-syllabus">
      {course.modules.map((module, index) => (
        <details key={module.id} open={isOpen || index === 0 || undefined}>
          <summary>
            <span>
              <strong>{module.title}</strong>
              {lessonCount(module.lessons)}
            </span>
            <AppIcon name="down" />
          </summary>
          {module.description ? <p>{module.description}</p> : null}
          <ol>
            {module.lessons.map((lesson) => (
              <li key={lesson.id}>
                <AppIcon name={ICONS[lesson.kind]} size={20} />
                <span>{lesson.title}</span>
                <small>{[KINDS[lesson.kind], lesson.duration].filter(Boolean).join(', ')}</small>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </div>
  );
}
