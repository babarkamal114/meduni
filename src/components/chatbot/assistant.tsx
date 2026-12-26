import { hasAi } from '@/lib/assistant/ai-answer';
import { getUser } from '@/lib/auth/getUser';
import { ChatbotWidget } from './chatbot-widget';

/** The assistant, told who is signed in and whether AI answers are switched on. */
export async function Assistant(): Promise<React.ReactElement> {
  return <ChatbotWidget isAi={hasAi()} userId={(await getUser())?.id ?? null} />;
}
