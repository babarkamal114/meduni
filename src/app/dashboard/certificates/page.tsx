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
import { getLearnerSnapshot } from '@/lib/data/learner';
import { certificateNumber } from '@/lib/data/learning';

export const metadata: Metadata = { title: 'Certificates' };

export default async function DashboardCertificatesPage(): Promise<React.ReactElement> {
  const user = await requireUser();
  const { modules } = await getLearnerSnapshot(user.id);
  const earned = modules.filter((module) => module.certifiedAt);
  const underway = modules.filter((module) => !module.certifiedAt && module.done > 0);

  return (
    <div className="app-page">
      <PageHead title="Certificates" text="You earn one for each module you finish, once its quizzes are passed." />
      {earned.length === 0 && underway.length === 0 ? (
        <EmptyPanel
          icon="certificate"
          title="Your first certificate starts here"
          text="Finish a module and pass its quizzes, and the certificate is ready straight away."
          href="/dashboard/learning"
          label="Choose a module"
        />
      ) : null}
      {earned.length > 0 ? (
        <ul className="app-certs">
          {earned.map((module) => (
            <li key={module.id}>
              <Link href={`/dashboard/learning/certificate/${module.slug}`} tabIndex={-1} aria-hidden="true">
                <CertificateFrame
                  isThumbnail
                  data={{
                    userName: user.full_name?.trim() || 'Your name',
                    hasName: Boolean(user.full_name?.trim()),
                    moduleTitle: module.title,
                    moduleSlug: module.slug,
                    certifiedAt: module.certifiedAt!,
                    lessons: module.done,
                    quizzes: module.lessons.filter((lesson) => lesson.isQuiz && lesson.done).length,
                    number: certificateNumber(user.id, module.id),
                  }}
                />
              </Link>
              <h2>{module.title}</h2>
              <p>
                Earned{' '}
                {formatCertificateDate(module.certifiedAt!)}
              </p>
              <div className="mu-actions">
                <LinkButton href={`/dashboard/learning/certificate/${module.slug}`} label="View and share" size="md" />
                {canPrintName(user.full_name ?? '') ? <DownloadCertificate slug={module.slug} variant="secondary" size="md" /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {underway.length > 0 ? (
        <>
          <h2 className="app-subhead">On the way</h2>
          <ul className="app-shelf is-wide">
            {underway.map((module) => (
              <li key={module.id}>
                <Link href={`/dashboard/learning/module/${module.slug}`}>
                  <SliceMeter done={module.done} total={module.total} size={64} />
                  <span>
                    <strong>{module.title}</strong>
                    {module.done === module.total
                      ? 'All lessons done. Pass the remaining quizzes to finish.'
                      : `${module.total - module.done} ${module.total - module.done === 1 ? 'lesson' : 'lessons'} to go`}
                  </span>
                  <AppIcon name="next" />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
