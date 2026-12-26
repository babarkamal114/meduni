'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AppIcon } from '@/components/dashboard/app-icon';
import { MAX_QUESTION } from '@/lib/assistant/types';
import { ChatText } from './message-bubble';
import { suggestionsFor } from './suggestions';
import { useChat, type Message } from './use-chat';

interface ChatbotWindowProps {
  isAi: boolean;
  /** Set for members, so that one person's chat is never shown to the next. */
  userId: string | null;
  onClose: () => void;
}

const isPhone = (): boolean => window.matchMedia('(max-width: 640px)').matches;

export function ChatbotWindow({ isAi, userId, onClose }: ChatbotWindowProps): React.ReactElement {
  const path = usePathname();
  const router = useRouter();
  const { messages, isBusy, send, retry, stop, clear } = useChat(userId ?? 'visitor', path);
  const [draft, setDraft] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const isFollowing = useRef(true);
  const last = messages.at(-1);

  // On a phone, focusing the box would bring up the keyboard over the suggestions.
  useEffect(() => (isPhone() ? log.current : box.current)?.focus({ preventScroll: true }), []);

  // Follow the answer as it grows, unless the reader has scrolled up.
  useEffect(() => {
    if (isFollowing.current && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!box.current) return;
    box.current.style.height = 'auto';
    box.current.style.height = `${box.current.scrollHeight}px`;
  }, [draft]);

  // On a phone the chat covers the page, so the page behind must not scroll.
  useEffect(() => {
    if (!isPhone()) return;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, []);

  const ask = (text: string): void => {
    const question = text.trim();
    if (!question || isBusy || question.length > MAX_QUESTION) return;
    isFollowing.current = true;
    setDraft('');
    send(question);
    if (!isPhone()) box.current?.focus({ preventScroll: true });
  };

  const follow = (): void => {
    if (isPhone()) onClose();
  };

  const askPerson = (): void => {
    const questions = messages.filter((item) => item.role === 'user').slice(-4);
    try {
      sessionStorage.setItem('meduni:question', questions.map((item) => item.content).join('\n\n'));
      window.dispatchEvent(new Event('meduni:question'));
    } catch {}
    router.push('/contact?about=dates');
    follow();
  };

  const extras = (message: Message): React.ReactElement => (
    <>
      {message.links?.length ? (
        <ul className="chat-links">
          {message.links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} onClick={follow}>
                <strong>{link.title}</strong>
                <span>{link.note}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {message === last && !isBusy ? (
        <div className="chat-choices">
          {message.failed ? (
            <button type="button" onClick={retry}>
              Try again
            </button>
          ) : null}
          {message.offersPerson ? (
            <button type="button" onClick={askPerson}>
              Send my question to the team
            </button>
          ) : null}
          {message.questions?.map((question) => (
            <button key={question} type="button" onClick={() => ask(question)}>
              {question}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <section className="chat-window" role="dialog" aria-label="MedUni assistant" onKeyDown={(event) => event.key === 'Escape' && onClose()}>
      <header>
        <h2>MedUni assistant</h2>
        {messages.length ? (
          <button type="button" className="chat-clear" onClick={() => { clear(); box.current?.focus(); }}>
            Start again
          </button>
        ) : null}
        <button type="button" className="chat-close" onClick={onClose} aria-label="Close the assistant">
          <AppIcon name="close" />
        </button>
      </header>
      <div
        ref={log}
        className="chat-log"
        tabIndex={0}
        role="group"
        aria-label="Conversation"
        onScroll={({ currentTarget: at }) => {
          isFollowing.current = at.scrollHeight - at.scrollTop - at.clientHeight < 60;
        }}
      >
        {messages.length === 0 ? (
          <div className="chat-start">
            <p>{isAi ? 'Ask about a clinical topic, a webinar or your account.' : 'Ask about webinars, courses, tickets or your account.'}</p>
            <div className="chat-choices">
              {suggestionsFor(path, Boolean(userId), isAi).map((question) => (
                <button key={question} type="button" onClick={() => ask(question)}>
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {messages.map((message) => (
          <div key={message.id} className={`chat-message is-${message.role}${message.failed ? ' is-failed' : ''}`}>
            <span className="mu-visually-hidden">{message.role === 'user' ? 'You said:' : 'The assistant said:'}</span>
            {message.role === 'user' ? (
              <p>{message.content}</p>
            ) : message.content ? (
              <ChatText text={message.content} onFollow={follow} />
            ) : (
              <svg className="chat-wait" viewBox="0 0 64 20" aria-hidden="true">
                <path d="M1 11h15l3-5 4 11 4-15 4 13 3-4h29" pathLength={1} />
              </svg>
            )}
            {message.role === 'assistant' ? extras(message) : null}
          </div>
        ))}
      </div>
      <p className="mu-visually-hidden" role="status">
        {isBusy ? 'Working on an answer' : last?.role === 'assistant' ? last.content.replace(/\*\*|\[([^\]]+)\]\([^)]+\)/g, '$1') : ''}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
        }}
      >
        <div className="chat-box">
          <textarea
            ref={box}
            rows={1}
            value={draft}
            maxLength={MAX_QUESTION}
            placeholder="Type your question"
            aria-label="Your question"
            aria-describedby="chat-note"
            enterKeyHint="send"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              ask(draft);
            }}
          />
          {isBusy ? (
            <button type="button" onClick={stop} aria-label="Stop the answer">
              <svg viewBox="0 0 24 24" width={22} aria-hidden="true">
                <path d="M7.5 7.5h9v9h-9z" fill="currentColor" />
              </svg>
            </button>
          ) : (
            <button type="submit" disabled={!draft.trim()} aria-label="Send">
              <svg viewBox="0 0 24 24" width={22} aria-hidden="true">
                <path d="M12 19V5.5M6 11.5l6-6 6 6" />
              </svg>
            </button>
          )}
        </div>
        <p id="chat-note">
          {draft.length > MAX_QUESTION - 100
            ? `${MAX_QUESTION - draft.length} characters left`
            : isAi
              ? 'AI can be wrong. For study only, so check anything clinical and leave out patient details.'
              : 'Automatic answers from our help pages. Please leave out patient details.'}
        </p>
      </form>
    </section>
  );
}
