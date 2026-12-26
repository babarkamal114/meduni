import { AppIcon } from '../app-icon';
import { Quiz } from '../quiz';
import { LessonVideoPlayer } from './lesson-video-player';
import type { ContentItem, ContentQuizItem } from '@/lib/data/learning';
import { toPublicQuestions } from '@/lib/data/learner';

interface ContentViewProps {
  content: ContentItem | ContentQuizItem;
  passed: boolean;
}

export function ContentView({ content, passed }: ContentViewProps): React.ReactElement {
  const back = '/dashboard/learning?show=materials';
  if (content.type === 'quiz') {
    return (
      <Quiz
        kind="content"
        id={content.id}
        title={content.title}
        intro={content.description || undefined}
        questions={toPublicQuestions('questions' in content ? content.questions : [])}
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
