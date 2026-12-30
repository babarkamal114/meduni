import type { Metadata } from 'next';
import Link from 'next/link';
import { AppIcon } from '@/components/dashboard/app-icon';
import { CertificateFrame } from '@/components/dashboard/certificate-frame';
import { DownloadCertificate } from '@/components/dashboard/download-certificate';
import { EmptyPanel } from '@/components/dashboard/empty-panel';
import { PageHead } from '@/components/dashboard/page-head';
import { SliceMeter } from '@/components/dashboard/slice-meter';
import { LinkButton } from '@/components/marketing/link-button';
import { requireUser } from '@/lib/auth/requireUser';
import { canPrintName, formatCertificateDate } from '@/lib/certificate/design';
import { getLearnerSnapshot, type LearnerCourse, type LearnerModule } from '@/lib/data/learner';
import { isFinalNext } from '@/lib/utils/final-quiz';
import { certificateNumber, type CertificateData } from '@/lib/data/learning';

export const metadata: Metadata = { title: 'Certificates' };

/** What is still between them and the certificate. */
function leftToDo(course: LearnerCourse): string {
  if (isFinalNext(course)) return 'Every module done. Pass the final quiz to finish.';
  const left = course.total - course.done;
  return `${left} ${left === 1 ? 'lesson' : 'lessons'} to go, then the final quiz`;
}

export default async function DashboardCertificatesPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { courses, modules } = await getLearnerSnapshot(user.id);
  const name = user.full_name?.trim() ?? '';
  const certificate = (kind: CertificateData['kind'], id: string, title: string, certifiedAt: string, own: LearnerModule[]): CertificateData => {
    const finished = own.flatMap((module) => module.lessons).filter((lesson) => lesson.done);
    return { kind, userName: name || 'Your name', hasName: Boolean(name), title, ref: id, certifiedAt, lessons: finished.length, quizzes: finished.filter((lesson) => lesson.isQuiz).length, number: certificateNumber(user.id, id) };
  };
  const earned = [
    ...courses.filter((course) => course.certifiedAt).map((course) => certificate('course', course.id, course.title, course.certifiedAt!, course.modules)),
    ...modules.filter((module) => module.certifiedAt).map((module) => certificate('module', module.id, module.title, module.certifiedAt!, [module])),
  ];
  const underway = courses.filter((course) => course.finalQuiz && !course.certifiedAt && course.done > 0 && !course.needsBuying);

  return (
    <div className="app-page">
      <PageHead title="Certificates" text="You earn one for each course, when you pass its final quiz." />
      {earned.length === 0 && underway.length === 0 ? (
        <EmptyPanel
          icon="certificate"
          title="Your first certificate starts here"
          text="Finish every module of a course and pass its final quiz. The certificate is ready straight away."
          href="/dashboard/learning"
          label="Choose a course"
        />
      ) : null}
      {earned.length > 0 ? (
        <ul className="app-certs">
          {earned.map((data) => (
            <li key={data.ref}>
              <Link href={`/dashboard/learning/certificate/${data.ref}`} tabIndex={-1} aria-hidden="true">
                <CertificateFrame isThumbnail data={data} />
              </Link>
              <h2>{data.title}</h2>
              <p>
                {data.kind === 'course' ? 'Course' : 'Single module'}, earned {formatCertificateDate(data.certifiedAt)}
              </p>
              <div className="mu-actions">
                <LinkButton href={`/dashboard/learning/certificate/${data.ref}`} label="View and share" size="md" />
                {canPrintName(name) ? <DownloadCertificate certificateRef={data.ref} variant="secondary" size="md" /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {underway.length > 0 ? (
        <>
          <h2 className="app-subhead">On the way</h2>
          <ul className="app-shelf">
            {underway.map((course) => (
              <li key={course.id}>
                <SliceMeter done={course.done} total={course.total} size={64} />
                <div>
                  <Link href={`/dashboard/learning/course/${course.slug}${isFinalNext(course) ? '/final-quiz' : ''}`}>{course.title}</Link>
                  <span>{leftToDo(course)}</span>
                </div>
                <AppIcon name="next" />
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
