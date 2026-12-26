import { Fragment } from 'react';
import Link from 'next/link';

const INLINE = /(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\))/;

function Inline({ text, onFollow }: { text: string; onFollow: () => void }): React.ReactElement {
  return (
    <>
      {text.split(INLINE).map((part, index) => {
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link && /^\/(?!\/)/.test(link[2])) {
          return (
            <Link key={index} href={link[2]} onClick={onFollow}>
              {link[1]}
            </Link>
          );
        }
        if (link) return /^mailto:/.test(link[2]) ? <a key={index} href={link[2]}>{link[1]}</a> : <Fragment key={index}>{link[1]}</Fragment>;
        if (/^\*\*.+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
        return <Fragment key={index}>{part}</Fragment>;
      })}
    </>
  );
}

/** Turns the assistant's text into paragraphs and lists. It builds elements, never HTML, so nothing in the text can run. */
export function ChatText({ text, onFollow }: { text: string; onFollow: () => void }): React.ReactElement {
  const blocks: { kind: 'p' | 'ul' | 'ol'; lines: string[] }[] = [];
  let isBreak = true;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      isBreak = true;
      continue;
    }
    const kind = /^[-*•] /.test(line) ? 'ul' : /^\d+[.)] /.test(line) ? 'ol' : 'p';
    const words = kind === 'p' ? line.replace(/^#+ /, '') : line.replace(/^([-*•]|\d+[.)]) /, '');
    const last = blocks.at(-1);
    if (last?.kind === kind && (kind !== 'p' || !isBreak)) last.lines.push(words);
    else blocks.push({ kind, lines: [words] });
    isBreak = false;
  }
  return (
    <>
      {blocks.map(({ kind: Tag, lines }, index) =>
        Tag === 'p' ? (
          <p key={index}>
            <Inline text={lines.join(' ')} onFollow={onFollow} />
          </p>
        ) : (
          <Tag key={index}>
            {lines.map((line, at) => (
              <li key={at}>
                <Inline text={line} onFollow={onFollow} />
              </li>
            ))}
          </Tag>
        )
      )}
    </>
  );
}
