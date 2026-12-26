/**
 * Lesson content. The editor saves a tree of blocks as JSON. Lessons written before
 * it hold plain text with a little markup ("## ", "- ", **bold**), which is turned
 * into the same tree here, so both kinds read and edit alike.
 */
export interface Mark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface Block {
  type: string;
  attrs?: Record<string, unknown>;
  content?: Block[];
  text?: string;
  marks?: Mark[];
}

const INLINE = /(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\((?:https?:\/\/|\/)[^\s)]+\))/;

/** Only addresses that are safe to follow or load. */
export function safeUrl(value: unknown): string | null {
  return typeof value === 'string' && /^(https?:\/\/|mailto:|\/(?!\/))/i.test(value) ? value : null;
}

function inline(text: string): Block[] {
  return text
    .split('\n')
    .flatMap((line, index): Block[] => [
      ...(index ? [{ type: 'hardBreak' }] : []),
      ...line
        .split(INLINE)
        .filter(Boolean)
        .map((part): Block => {
          if (/^\*\*[^*]+\*\*$/.test(part)) return { type: 'text', text: part.slice(2, -2), marks: [{ type: 'bold' }] };
          const link = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
          if (link) return { type: 'text', text: link[1], marks: [{ type: 'link', attrs: { href: link[2] } }] };
          return { type: 'text', text: part };
        }),
    ]);
}

function fromPlainText(text: string): Block {
  const blocks: Block[] = [];
  let open: { kind: string; lines: string[] } | null = null;
  const close = (): void => {
    if (!open) return;
    const { kind, lines } = open;
    blocks.push(
      kind === 'paragraph'
        ? { type: kind, content: inline(lines.join('\n')) }
        : { type: kind, content: lines.map((line) => ({ type: 'listItem', content: [{ type: 'paragraph', content: inline(line) }] })) }
    );
    open = null;
  };
  const add = (kind: string, line: string): void => {
    if (open?.kind !== kind) close();
    open ??= { kind, lines: [] };
    open.lines.push(line);
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    const heading = line.match(/^(#{2,3}) (.+)$/);
    const picture = line.match(/^!\[(.*)\]\(((?:https?:\/\/|\/)[^\s)]+)\)$/);
    if (!line.trim()) close();
    else if (heading) {
      close();
      blocks.push({ type: 'heading', attrs: { level: heading[1].length }, content: inline(heading[2]) });
    } else if (picture) {
      close();
      blocks.push({ type: 'image', attrs: { src: picture[2], alt: picture[1] } });
    } else if (/^[-*] /.test(line)) add('bulletList', line.slice(2));
    else if (/^\d+[.)] /.test(line)) add('orderedList', line.replace(/^\d+[.)] /, ''));
    else add('paragraph', line);
  }
  close();
  return { type: 'doc', content: blocks };
}

export function parseDocument(text: string | null | undefined): Block {
  const source = text?.trim() ?? '';
  if (source.startsWith('{"type":"doc"')) {
    try {
      return JSON.parse(source) as Block;
    } catch {
      return { type: 'doc', content: [] };
    }
  }
  return fromPlainText(source);
}

/** The words alone, for counting and for checking whether anything was written. */
export function plainText(block: Block): string {
  if (block.text) return block.text;
  return (block.content ?? []).map(plainText).join(block.type === 'paragraph' || block.type === 'heading' ? '' : ' ');
}

const hasPicture = (block: Block): boolean => block.type === 'image' || (block.content ?? []).some(hasPicture);

export function isBlank(text: string | null | undefined): boolean {
  if (!text?.trim()) return true;
  const doc = parseDocument(text);
  return !plainText(doc).trim() && !hasPicture(doc);
}

/** Reading time at a careful study pace of 180 words a minute. */
export function readingMinutes(text: string): number | null {
  const words = plainText(parseDocument(text)).split(/\s+/).filter(Boolean).length;
  return words ? Math.max(1, Math.round(words / 180)) : null;
}
