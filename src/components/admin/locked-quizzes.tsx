'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@astryxdesign/core/Button';
import { useToast } from '@astryxdesign/core/Toast';
import { unlockQuiz } from '@/app/admin/people/actions';
import { AppIcon } from '@/components/dashboard/app-icon';
import { ukDateTime } from '@/lib/utils/uk-time';

/** Quizzes this person left twice, with a way to open them early. */
export function LockedQuizzes({ personId, quizzes }: { personId: string; quizzes: { quizId: string; title: string; until: string }[] }): React.ReactElement {
  const router = useRouter();
  const toast = useToast();
  const [busy, start] = useTransition();
  const unlock = (quizId: string): void =>
    start(async () => {
      const result = await unlockQuiz(personId, quizId).catch(() => ({ success: false as const, error: 'That did not work. Try again.' }));
      toast(result.success ? { body: 'Quiz unlocked' } : { body: result.error, type: 'error' });
      router.refresh();
    });
  return (
    <section>
      <h2>Locked quizzes</h2>
      <ul className="adm-rows">
        {quizzes.map((quiz) => (
          <li key={quiz.quizId}>
            <AppIcon name="lock" />
            <div>
              <h3>{quiz.title}</h3>
              <p>Left twice while answering. Opens again {ukDateTime(quiz.until)}.</p>
            </div>
            <Button label="Unlock now" variant="secondary" size="md" isLoading={busy} onClick={() => unlock(quiz.quizId)} aria-label={`Unlock ${quiz.title} now`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
