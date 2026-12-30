export interface Attachment {
  name: string;
  type: string;
  content: Buffer;
}

export interface Outgoing {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: Attachment[];
  /** Holds a code or a sign-in link, so no copy is kept. */
  isSecret?: boolean;
}

export interface SendResult {
  ok: boolean;
  provider?: 'microsoft' | 'resend';
  error?: string;
  mayHaveSent?: boolean;
  /** It had already been sent, so nothing happened. */
  isRepeat?: boolean;
}
