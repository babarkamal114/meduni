'use client';

import './chatbot.css';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import { readChat, saveChat } from './use-chat';

// Loaded the first time someone opens it, so it costs nothing on a page view.
const load = (): Promise<typeof import('./chatbot-window')> => import('./chatbot-window');
const ChatbotWindow = dynamic(() => load().then((file) => file.ChatbotWindow), { ssr: false });

interface ChatbotWidgetProps {
  isAi: boolean;
  userId: string | null;
}

export function ChatbotWidget({ isAi, userId }: ChatbotWidgetProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const who = userId ?? 'visitor';

  // Stays open when a wide screen moves from the public site to the dashboard.
  useEffect(() => {
    if (readChat(who).isOpen && window.matchMedia('(min-width: 641px)').matches) setIsOpen(true);
  }, [who]);

  const toggle = (next: boolean): void => {
    setIsOpen(next);
    saveChat(who, { isOpen: next });
    if (!next) requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <div className={`chat ${isOpen ? 'is-open' : ''}`}>
      {isOpen ? <ChatbotWindow key={who} isAi={isAi} userId={userId} onClose={() => toggle(false)} /> : null}
      <button ref={opener} type="button" className="chat-opener" aria-expanded={isOpen} aria-label="Ask a question" onPointerEnter={() => void load()} onClick={() => toggle(!isOpen)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5h16v11.5h-8.5L7 20.5v-4H4zM7 11h2.2l1.3-2.5 2 5 1.4-2.5H17" />
        </svg>
        <span>Ask a question</span>
      </button>
    </div>
  );
}
