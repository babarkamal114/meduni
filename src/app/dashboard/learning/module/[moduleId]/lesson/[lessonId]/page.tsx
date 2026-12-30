import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { LessonCompleteButton } from '@/components/dashboard/lesson-complete-button';
import { LessonVideoPlayer } from '@/components/dashboard/learning/lesson-video-player';
import { ModuleLessonQuiz } from '@/components/dashboard/module-lesson-quiz';
import { pulseGroups } from '@/components/dashboard/pulse-groups';
import { PulseTrack } from '@/components/dashboard/pulse-track';
import { headingsIn, RichText } from '@/components/dashboard/rich-text';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { openFiles } from '@/lib/storage/files';
import { readQuizGuard } from '@/lib/data/quiz-guard';
import { getLessonById, getModulePassThreshold } from '@/lib/data/learning';
import { priceLabel } from '@/lib/orders/paths';
import { findLesson, type LearnerLesson, type LearnerModule, type LessonPlace } from '@/lib/data/learner';

interface LessonPageProps {
  params: Promise<{ moduleId: string; lessonId: string }>;
}

type Step = { module: LearnerModule; lesson: LearnerLesson };
const hrefOf = ({ module, lesson }: Step): string => `/dashboard/learning/module/${module.slug}/lesson/${lesson.id}`;

async function load(params: LessonPageProps['params']): Promise<{ place: LessonPlace; isAdmin: boolean; userId: string } | null> {
  const [{ lessonId }, user] = await Promise.all([params, requireUser()]);
  const isAdmin = user.role === 'admin';
  const place = (await findLesson(user.id, lessonId)) ?? (isAdmin ? await findLesson(user.id, lessonId, true) : null);
  return place && { place, isAdmin, userId: user.id };
}

export async function generateMetadata({ params }: LessonPageProps): Promise<Metadata> {
  return { title: (await load(params))?.place.lesson.title ?? 'Lesson' };
}

export default async function LessonPage({ params }: LessonPageProps): Promise<React.ReactElement> {
  const loaded = await load(params);
  if (!loaded) notFound();
  const { place, isAdmin, userId } = loaded;
  const { course, module: parent, lesson: current, previous, following, blockedBy } = place;
  const courseHref = `/dashboard/learning/course/${course.slug}`;
  const isShut = current.locked && !isAdmin;
  // The content is only read once the lock has been checked.
  const found = isShut ? null : await getLessonById(current.id);
  const data = found && { ...found, lesson: { ...found.lesson, body: openFiles(found.lesson.body), videoUrl: openFiles(found.lesson.videoUrl) } };
  if (!isShut && !data) notFound();
  const guard = await readQuizGuard(userId, current.id);
  const position = `Lesson ${parent.lessons.findIndex((lesson) => lesson.id === current.id) + 1} of ${parent.total}`;
  const parts = data && !current.isQuiz ? headingsIn(data.lesson.body) : [];
  const next = following && { title: following.lesson.title, href: hrefOf(following), isQuiz: following.lesson.isQuiz };

  return (
    <div className="app-page app-lesson">
      <aside>
        <Link href={courseHref} className="app-back">
          <AppIcon name="back" size={18} />
          {course.title}
        </Link>
        <details>
          <summary>
            <span>
              {position}
              <small>{parent.title}</small>
            </span>
          </summary>
        </details>
        <div className="app-outline">
          {course.modules.map((module) => (
            <details key={module.id} open={module.id === parent.id || undefined}>
              <summary>
                {module.title}
                <AppIcon name="down" size={16} />
              </summary>
              <ol>
                {module.lessons.map((lesson, index) => (
                  <li key={lesson.id}>
                    <Link href={hrefOf({ module, lesson })} aria-current={lesson.id === current.id ? 'page' : undefined} className={lesson.locked ? 'is-locked' : ''}>
                      <span aria-hidden="true">{lesson.done ? <AppIcon name="check" size={16} /> : lesson.locked ? <AppIcon name="lock" size={15} /> : index + 1}</span>
                      <span>
                        {lesson.title}
                        <span className="mu-visually-hidden">{lesson.done ? ' (finished)' : lesson.locked ? ' (locked)' : ''}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </aside>

      <article>
        <PulseTrack key={`${current.id}${current.done}`} groups={pulseGroups(course)} currentId={current.id} justDone={current.done ? current.id : undefined} caption={`${position} in ${parent.title}`} />
        {!data ? (
          <section className="lesson-shut">
            <AppIcon name="lock" size={44} />
            <h1>{current.title}</h1>
            {course.needsBuying ? (
              <>
                <p>This lesson is part of {course.title}, which costs {priceLabel(course.pence)}. Buy the course once to open every lesson in it.</p>
                <LinkButton href={courseHref} label="See the course" />
              </>
            ) : (
              <>
            <p>
              This opens once you finish {blockedBy ? `“${blockedBy.lesson.title}”` : 'the lesson before it'}
              {blockedBy && blockedBy.module.id !== parent.id ? ` in ${blockedBy.module.title}` : ''}.
            </p>
            <LinkButton href={blockedBy ? hrefOf(blockedBy) : courseHref} label={blockedBy?.lesson.isQuiz ? 'Go to that quiz' : 'Go to that lesson'} />
              </>
            )}
          </section>
        ) : (
          <>
            {current.locked ? <p className="app-notice">You can see this because you are an admin. For learners it is locked until they {course.needsBuying ? 'buy the course' : `finish “${blockedBy?.lesson.title}”`}.</p> : null}
            {current.isQuiz ? (
              <ModuleLessonQuiz
                key={current.id}
                lessonId={current.id}
                title={current.title}
                intro={data.lesson.body || undefined}
                total={data.lesson.questions?.length ?? 0}
                guard={guard}
                passThresholdPercent={await getModulePassThreshold(parent.id)}
                completed={current.done}
                bestScore={current.bestScore}
                reviewHref={`${courseHref}#${parent.slug}`}
                next={next}
                courseHref={courseHref}
              />
            ) : (
              <>
                <h1>{current.title}</h1>
                <p className="app-meta lesson-facts">
                  <AppIcon name={current.isVideo ? 'video' : 'learning'} size={20} />
                  {[
                    current.isVideo ? 'Video' : 'Reading',
                    current.duration !== 'TBA' && current.duration,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                  {current.done ? (
                    <span>
                      <AppIcon name="check" size={18} />
                      Finished
                    </span>
                  ) : null}
                </p>
                {parts.length > 2 ? (
                  <nav className="lesson-parts" aria-label="In this lesson">
                    <h2>In this lesson</h2>
                    <ol>
                      {parts.map((part) => (
                        <li key={part.id}>
                          <a href={`#${part.id}`}>{part.title}</a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                ) : null}
                {data.lesson.videoUrl ? (
                  <LessonVideoPlayer key={current.id} url={data.lesson.videoUrl} storageId={current.id} />
                ) : data.lesson.hasVideo ? (
                  <p className="app-notice">The video for this lesson is not ready yet. You can read the notes below.</p>
                ) : null}
                <RichText text={data.lesson.body} />
                <footer className="app-lesson-end">
                  <LessonCompleteButton key={current.id} lessonId={current.id} completed={current.done} next={next} courseHref={courseHref} />
                  {previous ? (
                    <Link href={hrefOf(previous)} className="lesson-previous">
                      <AppIcon name="back" size={18} />
                      <span>
                        Previous lesson
                        <small>{previous.lesson.title}</small>
                      </span>
                    </Link>
                  ) : null}
                </footer>
              </>
            )}
          </>
        )}
      </article>
    </div>
  );
}
