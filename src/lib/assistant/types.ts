export interface ChatLink {
  href: string;
  title: string;
  note: string;
}

/** One line of the reply as it arrives in the browser. */
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'links'; links: ChatLink[] }
  | { type: 'ask'; questions: string[] }
  /** Offer to send the question to the team. */
  | { type: 'person' }
  | { type: 'end' };

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export const MAX_QUESTION = 800;
export const MAX_TURNS = 8;
