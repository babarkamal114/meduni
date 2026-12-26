import Link from 'next/link';
import type { AdminModule } from '@/lib/data/admin';

export function LessonOutline({ module, current }: { module: AdminModule; current?: string }): React.ReactElement {
  return (
    <nav className="adm-outline" aria-label={`Lessons in ${module.title}`}>
      <h2>In this module</h2>
      <ol className="app-outline">
        {module.lessons.map((lesson, index) => (
          <li key={lesson.id}>
            <Link href={`/admin/learning/modules/${module.id}/lessons/${lesson.id}/edit`} aria-current={lesson.id === current ? 'page' : undefined}>
              <span>{index + 1}</span>
              <span>
                {lesson.title}
                {lesson.isDraft ? ' (draft)' : ''}
              </span>
            </Link>
          </li>
        ))}
        {current ? null : (
          <li>
            <a aria-current="page">
              <span>{module.lessons.length + 1}</span>
              <span>This one</span>
            </a>
          </li>
        )}
      </ol>
    </nav>
  );
}
