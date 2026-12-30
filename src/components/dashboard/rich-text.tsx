import { Fragment } from 'react';
import { parseDocument, safeUrl, type Block, type Mark } from '@/lib/content/document';

const MARKS: Record<string, 'strong' | 'em' | 'u' | 's' | 'code'> = { bold: 'strong', italic: 'em', underline: 'u', strike: 's', code: 'code' };
const PLAIN: Record<string, 'p' | 'ul' | 'ol' | 'li' | 'blockquote' | 'tr'> = {
  paragraph: 'p',
  bulletList: 'ul',
  orderedList: 'ol',
  listItem: 'li',
  blockquote: 'blockquote',
  tableRow: 'tr',
};
const CALLOUTS: Record<string, string> = { key: 'Key point', warning: 'Take care', tip: 'Tip' };

function marked(text: string, marks: Mark[] = []): React.ReactNode {
  return marks.reduce<React.ReactNode>((inner, mark) => {
    if (mark.type === 'link') {
      const href = safeUrl(mark.attrs?.href);
      if (!href) return inner;
      const outside = href.startsWith('http');
      return (
        <a href={href} target={outside ? '_blank' : undefined} rel={outside ? 'noopener noreferrer' : undefined}>
          {inner}
        </a>
      );
    }
    const Tag = MARKS[mark.type];
    return Tag ? <Tag>{inner}</Tag> : inner;
  }, text);
}

const textOf = (block: Block): string => block.text ?? (block.content ?? []).map(textOf).join('');
const anchorOf = (block: Block): string =>
  `part-${textOf(block)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')}`;

/** The main headings in a lesson, for a list of links to them. */
export function headingsIn(text: string): { id: string; title: string }[] {
  const parts = (parseDocument(text).content ?? []).filter((block) => block.type === 'heading' && block.attrs?.level !== 3 && textOf(block).trim());
  return parts.map((block) => ({ id: anchorOf(block), title: textOf(block) })).filter((part, index, all) => all.findIndex((other) => other.id === part.id) === index);
}

function Node({ block }: { block: Block }): React.ReactNode {
  if (block.type === 'text') return marked(block.text ?? '', block.marks);
  const children = (block.content ?? []).map((child, index) => <Node key={index} block={child} />);
  const Tag = PLAIN[block.type];
  if (Tag) return <Tag>{children}</Tag>;
  switch (block.type) {
    case 'heading':
      return block.attrs?.level === 3 ? <h3>{children}</h3> : <h2 id={anchorOf(block)}>{children}</h2>;
    case 'hardBreak':
      return <br />;
    case 'horizontalRule':
      return <hr />;
    case 'codeBlock':
      return <pre>{children}</pre>;
    case 'callout': {
      const tone = String(block.attrs?.tone ?? 'key');
      return (
        <aside className={`app-callout is-${CALLOUTS[tone] ? tone : 'key'}`}>
          <strong>{CALLOUTS[tone] ?? CALLOUTS.key}</strong>
          {children}
        </aside>
      );
    }
    case 'image': {
      const src = safeUrl(block.attrs?.src);
      // eslint-disable-next-line @next/next/no-img-element
      return src ? <img src={src} alt={String(block.attrs?.alt ?? '')} loading="lazy" /> : null;
    }
    case 'table':
      return (
        <div className="app-table">
          <table>
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case 'tableHeader':
    case 'tableCell': {
      const Cell = block.type === 'tableHeader' ? 'th' : 'td';
      return (
        <Cell colSpan={Number(block.attrs?.colspan) || 1} rowSpan={Number(block.attrs?.rowspan) || 1}>
          {children}
        </Cell>
      );
    }
    default:
      return <Fragment>{children}</Fragment>;
  }
}

/** Shows lesson content. It is built from known blocks only, so nothing typed into a lesson can run as code. */
export function RichText({ text }: { text: string }): React.ReactElement {
  return (
    <div className="app-reading">
      <Node block={parseDocument(text)} />
    </div>
  );
}
