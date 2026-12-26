import { LessonVideoPlayer } from './learning/lesson-video-player';

export function WebinarReplayPlayer({ replayUrl, slug }: { replayUrl: string; slug: string }): React.ReactElement {
  return <LessonVideoPlayer url={replayUrl} storageId={`replay-${slug}`} />;
}
