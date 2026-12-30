import { AppIcon } from '../app-icon';
import { Quiz } from '../quiz';
import { LessonVideoPlayer } from './lesson-video-player';
import type { ContentItem, ContentQuizItem } from '@/lib/data/learning';
import type { QuizGuard } from '@/lib/data/quiz-guard';

interface ContentViewProps {
  content: ContentItem | ContentQuizItem;
  passed: boolean;
  guard: QuizGuard;
}

export function ContentView({ content, passed, guard }: ContentViewProps): React.ReactElement {
  const back = '/dashboard/learning?show=materials';
  if (content.type === 'quiz') {
    return (
      <Quiz
        kind="content"
        id={content.id}
        title={content.title}
        intro={content.description || undefined}
        total={'questions' in content ? content.questions.length : 0}
        guard={guard}
        passPercent={100}
        alreadyPassed={passed}
        nextHref={back}
        nextLabel="Back to weekly materials"
      />
    );
  }

  return (
    <article>
      <h1>{content.title}</h1>
      {content.meta ? <p className="app-meta">{content.meta}</p> : null}
      {content.type === 'video' ? (
        content.videoUrl ? (
          <LessonVideoPlayer url={content.videoUrl} storageId={content.id} />
        ) : (
          <p className="app-notice">This video is not ready yet. Check back soon.</p>
        )
      ) : content.downloadUrl ? (
        <>
          <object className="app-pdf" data={content.downloadUrl} type="application/pdf" aria-label={content.title}>
            <p className="app-notice">Your browser cannot show PDFs on the page. Open it in a new tab instead.</p>
          </object>
          <p>
            <a className="app-textlink" href={content.downloadUrl} target="_blank" rel="noopener noreferrer">
              <AppIcon name="download" size={19} /> Open or save the PDF
            </a>
          </p>
        </>
      ) : (
        <p className="app-notice">This file has not been uploaded yet. Check back soon.</p>
      )}
      {content.description ? (
        <div className="app-reading">
          <p>{content.description}</p>
        </div>
      ) : null}
    </article>
  );
}
