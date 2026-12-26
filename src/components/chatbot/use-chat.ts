'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_TURNS, type ChatEvent, type ChatLink } from '@/lib/assistant/types';

export interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  links?: ChatLink[];
  questions?: string[];
  offersPerson?: boolean;
  /** The reply did not arrive. */
  failed?: boolean;
}

const KEY = 'meduni:chat';

/** Kept until the tab closes, so a chat survives moving between pages. Storage can be blocked, and that is fine. */
export function readChat(who: string): { messages: Message[]; isOpen: boolean } {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    // A chat never carries over from one account to another.
    if (saved?.who === who && Array.isArray(saved.messages)) return saved;
  } catch {}
  return { messages: [], isOpen: false };
}

export function saveChat(who: string, change: Partial<{ messages: Message[]; isOpen: boolean }>): void {
  try {
    const next = { ...readChat(who), ...change, who };
    if (next.messages.length || next.isOpen) sessionStorage.setItem(KEY, JSON.stringify(next));
    else sessionStorage.removeItem(KEY);
  } catch {}
}

export function useChat(who: string, path: string): {
  messages: Message[];
  isBusy: boolean;
  send: (text: string) => void;
  retry: () => void;
  stop: () => void;
  clear: () => void;
} {
  const [messages, setMessages] = useState<Message[]>(() => readChat(who).messages);
  const [isBusy, setIsBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const place = useRef(path);
  place.current = path;

  useEffect(() => {
    if (!isBusy) saveChat(who, { messages: messages.slice(-30) });
  }, [messages, isBusy, who]);
  useEffect(() => () => request.current?.abort(), []);

  const ask = useCallback(async (text: string, before: Message[]) => {
    const id = Date.now();
    const answer: Message = { id: id + 1, role: 'assistant', content: '' };
    const update = (change: (now: Message) => Partial<Message>): void => setMessages((all) => all.map((item) => (item.id === answer.id ? { ...item, ...change(item) } : item)));
    setMessages([...before, { id, role: 'user', content: text }, answer]);
    setIsBusy(true);
    const controller = new AbortController();
    request.current = controller;
    let isDone = false;
    try {
      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          path: place.current,
          history: before
            .filter((item) => item.content && !item.failed)
            .slice(-MAX_TURNS)
            .map(({ role, content }) => ({ role, content: content.slice(0, 1500) })),
        }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const problem = await response.json().catch(() => null);
        throw new Error(problem?.error ?? '');
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (rest + value).split('\n');
        rest = lines.pop() ?? '';
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line) as ChatEvent;
          if (event.type === 'text') update((now) => ({ content: now.content + event.text }));
          else if (event.type === 'links') update(() => ({ links: event.links }));
          else if (event.type === 'ask') update(() => ({ questions: event.questions }));
          else if (event.type === 'person') update(() => ({ offersPerson: true }));
          else isDone = true;
        }
      }
      if (!isDone) throw new Error('');
    } catch (error) {
      if (controller.signal.aborted) update((now) => ({ content: now.content || 'Stopped.' }));
      else {
        const reason = error instanceof Error && /[.]$/.test(error.message) ? error.message : 'That did not go through. Check your connection and try again.';
        update((now) => ({ content: now.content ? `${now.content}\n\n${reason}` : reason, failed: true, offersPerson: true }));
      }
    } finally {
      if (request.current === controller) setIsBusy(false);
    }
  }, []);

  return {
    messages,
    isBusy,
    send: (text) => void ask(text, messages),
    retry: () => {
      const last = messages.findLastIndex((item) => item.role === 'user');
      if (last >= 0) void ask(messages[last].content, messages.slice(0, last));
    },
    stop: () => request.current?.abort(),
    clear: () => {
      request.current?.abort();
      request.current = null;
      setIsBusy(false);
      setMessages([]);
    },
  };
}
