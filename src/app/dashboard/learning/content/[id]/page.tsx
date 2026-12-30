import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { ContentView } from '@/components/dashboard/learning/content-view';
import { requireUser } from '@/lib/auth/requireUser';
import { openFiles } from '@/lib/storage/files';
import { readQuizGuard } from '@/lib/data/quiz-guard';
import { getContentById, getContentQuizPassedIds } from '@/lib/data/learning';

interface ContentPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ContentPageProps): Promise<Metadata> {
  return { title: (await getContentById((await params).id))?.title ?? 'Weekly material' };
}

export default async function ContentPage({ params }: ContentPageProps): Promise<React.ReactElement> {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const [content, passedIds, guard] = await Promise.all([getContentById(id), getContentQuizPassedIds(user.id), readQuizGuard(user.id, id)]);
  if (!content) notFound();
  const open = content.type === 'quiz' ? content : { ...content, videoUrl: openFiles('videoUrl' in content ? content.videoUrl : undefined), downloadUrl: openFiles('downloadUrl' in content ? content.downloadUrl : undefined) };
  return (
    <div className="app-page is-narrow">
      <Link href="/dashboard/learning?show=materials" className="app-back">
        <AppIcon name="back" size={18} />
        Weekly materials
      </Link>
      <ContentView content={open} passed={passedIds.has(id)} guard={guard} />
    </div>
  );
}
