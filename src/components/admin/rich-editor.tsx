'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import { Image } from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder } from '@tiptap/extensions';
import { StarterKit } from '@tiptap/starter-kit';
import { AppIcon, type AppIconName } from '@/components/dashboard/app-icon';
import { isBlank, parseDocument, safeUrl } from '@/lib/content/document';
import { Callout } from './callout-node';
import { uploadFile } from '@/lib/storage/upload';

interface RichEditorProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  size?: 'full' | 'short';
}

interface BlockChoice {
  name: string;
  hint: string;
  words: string;
  run: (editor: Editor) => void;
}

const BLOCKS: BlockChoice[] = [
  { name: 'Heading', hint: 'Start a new part', words: 'title h2', run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { name: 'Small heading', hint: 'A part within a part', words: 'subheading h3', run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { name: 'Bullet list', hint: 'Points in any order', words: 'ul unordered', run: (e) => e.chain().focus().toggleBulletList().run() },
  { name: 'Numbered list', hint: 'Steps to follow', words: 'ol ordered steps', run: (e) => e.chain().focus().toggleOrderedList().run() },
  { name: 'Key point', hint: 'What to remember', words: 'callout box highlight', run: (e) => e.chain().focus().toggleCallout('key').run() },
  { name: 'Take care', hint: 'A red flag or a risk', words: 'callout warning danger red flag', run: (e) => e.chain().focus().toggleCallout('warning').run() },
  { name: 'Tip', hint: 'An exam or bedside tip', words: 'callout hint', run: (e) => e.chain().focus().toggleCallout('tip').run() },
  { name: 'Table', hint: 'Compare things side by side', words: 'grid columns rows', run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { name: 'Quote', hint: 'Words from a patient or paper', words: 'blockquote', run: (e) => e.chain().focus().toggleBlockquote().run() },
  { name: 'Line', hint: 'Separate two parts', words: 'divider rule', run: (e) => e.chain().focus().setHorizontalRule().run() },
];

/** The word after a "/" at the start of an empty line, or null when the menu should be closed. */
function slashWord(editor: Editor): string | null {
  const { $from, empty } = editor.state.selection;
  if (!empty || $from.parent.type.name !== 'paragraph') return null;
  return $from.parent.textContent.match(/^\/([\p{L} ]{0,20})$/u)?.[1] ?? null;
}

/**
 * Writing area for lessons. What is on screen is what learners get. The value is the
 * block tree as JSON, or an empty string when nothing has been written.
 */
export function RichEditor({ label, value, onChange, placeholder = 'Write here, or type / to add a heading, list, table or key point', size = 'full' }: RichEditorProps): React.ReactElement {
  const id = useId();
  const [link, setLink] = useState<string | null>(null);
  const [note, setNote] = useState<{ text: string; isError?: boolean } | null>(null);
  const [slash, setSlash] = useState<{ word: string; top: number; left: number } | null>(null);
  const [pick, setPick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const report = useRef(onChange);
  report.current = onChange;
  const files = useRef<(list: File[]) => boolean>(() => false);
  const keys = useRef<(event: KeyboardEvent) => boolean>(() => false);

  const follow = (now: Editor): void => {
    const word = now.isFocused ? slashWord(now) : null;
    if (word === null || !box.current) return setSlash(null);
    const at = now.view.coordsAtPos(now.state.selection.from);
    const frame = box.current.getBoundingClientRect();
    setSlash({ word, top: at.bottom - frame.top + 6, left: Math.min(at.left - frame.left, frame.width - 290) });
    setPick(0);
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, defaultProtocol: 'https', isAllowedUri: (url) => Boolean(safeUrl(url)) } }),
      Image,
      TableKit.configure({ table: { resizable: false } }),
      Callout,
      Placeholder.configure({ placeholder }),
    ],
    // Without a value the editor starts with one empty line, which is where its hint shows.
    content: isBlank(value) ? '' : parseDocument(value),
    editorProps: {
      attributes: { class: 'app-reading', role: 'textbox', 'aria-multiline': 'true', 'aria-labelledby': id },
      handleKeyDown: (_view, event) => keys.current(event),
      handlePaste: (_view, event) => files.current([...(event.clipboardData?.files ?? [])]),
      handleDrop: (_view, event, _slice, moved) => !moved && files.current([...(event.dataTransfer?.files ?? [])]),
    },
    onUpdate: ({ editor: now }) => {
      const json = JSON.stringify(now.getJSON());
      report.current(isBlank(json) ? '' : json);
      follow(now);
    },
    onSelectionUpdate: ({ editor: now }) => follow(now),
    onBlur: () => setSlash(null),
  });

  const on = useEditorState({
    editor,
    selector: ({ editor: now }) =>
      now && {
        h2: now.isActive('heading', { level: 2 }),
        h3: now.isActive('heading', { level: 3 }),
        bold: now.isActive('bold'),
        italic: now.isActive('italic'),
        underline: now.isActive('underline'),
        bullets: now.isActive('bulletList'),
        numbers: now.isActive('orderedList'),
        callout: now.isActive('callout'),
        table: now.isActive('table'),
        image: now.isActive('image') ? String(now.getAttributes('image').alt ?? '') : null,
        link: now.isActive('link'),
        canUndo: now.can().undo(),
        canRedo: now.can().redo(),
      },
  });

  const addPicture = async (file: File): Promise<void> => {
    setNote({ text: 'Uploading the picture…' });
    const result = await uploadFile(file, (percent) => setNote({ text: `Uploading the picture, ${percent}%` }));
    if ('error' in result) return setNote({ text: result.error, isError: true });
    editor?.chain().focus().setImage({ src: result.url, alt: '' }).run();
    setNote({ text: 'Picture added. Click it to describe it for people who cannot see it.' });
  };
  const addPdf = async (file: File): Promise<void> => {
    setNote({ text: 'Uploading the PDF…' });
    const result = await uploadFile(file, (percent) => setNote({ text: `Uploading the PDF, ${percent}%` }));
    if ('error' in result) return setNote({ text: result.error, isError: true });
    const name = `${file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Handout'} (PDF)`;
    editor?.chain().focus().insertContent({ type: 'paragraph', content: [{ type: 'text', text: name, marks: [{ type: 'link', attrs: { href: result.url } }] }] }).run();
    setNote({ text: 'PDF added as a link. Learners open it from here. You can change its wording.' });
  };
  files.current = (list) => {
    if (!list.length) return false;
    const picture = list.find((file) => file.type.startsWith('image/'));
    const pdf = list.find((file) => file.type === 'application/pdf');
    if (picture) void addPicture(picture);
    else if (pdf) void addPdf(pdf);
    else setNote({ text: 'Only pictures and PDFs can go in the text. Add videos in the video box above.', isError: true });
    return true;
  };

  const found = slash ? BLOCKS.filter((block) => `${block.name} ${block.words}`.toLowerCase().includes(slash.word.trim().toLowerCase())) : [];
  const choose = (block: BlockChoice): void => {
    if (!editor) return;
    const { $from } = editor.state.selection;
    editor.chain().focus().deleteRange({ from: $from.start(), to: $from.end() }).run();
    block.run(editor);
    setSlash(null);
  };
  keys.current = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.stopPropagation();
      openLink();
      return true;
    }
    if (!slash || !found.length) return false;
    if (event.key === 'Escape') setSlash(null);
    else if (event.key === 'ArrowDown') setPick((now) => (now + 1) % found.length);
    else if (event.key === 'ArrowUp') setPick((now) => (now - 1 + found.length) % found.length);
    else if (event.key === 'Enter' || event.key === 'Tab') choose(found[pick] ?? found[0]);
    else return false;
    return true;
  };

  const openLink = (): void => setLink(String(editor?.getAttributes('link').href ?? ''));
  const saveLink = (): void => {
    if (!editor || link === null) return;
    const typed = link.trim();
    const href = typed && !/^(https?:|mailto:|\/)/i.test(typed) ? (typed.includes('@') ? `mailto:${typed}` : `https://${typed}`) : typed;
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href) chain.unsetLink().run();
    else if (editor.state.selection.empty && !editor.isActive('link')) chain.insertContent({ type: 'text', text: typed, marks: [{ type: 'link', attrs: { href } }] }).run();
    else chain.setLink({ href }).run();
    setLink(null);
  };

  useEffect(() => {
    if (!note || note.isError || note.text.endsWith('%') || note.text.endsWith('…')) return;
    const timer = setTimeout(() => setNote(null), 7000);
    return () => clearTimeout(timer);
  }, [note]);

  const tool = (name: string, run: () => void, face: { icon?: AppIconName; text?: React.ReactNode }, active = false, disabled = false): React.ReactElement => (
    <button key={name} type="button" aria-label={name} title={name} aria-pressed={active} disabled={disabled || !editor} onMouseDown={(event) => event.preventDefault()} onClick={run}>
      {face.icon ? <AppIcon name={face.icon} size={20} /> : face.text}
    </button>
  );
  const chain = (): ReturnType<Editor['chain']> => editor!.chain().focus();

  return (
    <div className={`rich ${size === 'short' ? 'is-short' : ''}`}>
      <p id={id} className="rich-label">
        {label}
      </p>
      <div className="rich-box" ref={box}>
        <div className="rich-tools" role="toolbar" aria-label={`Formatting for ${label.toLowerCase()}`}>
          {tool('Heading', () => chain().toggleHeading({ level: 2 }).run(), { text: 'H' }, on?.h2)}
          {tool('Small heading', () => chain().toggleHeading({ level: 3 }).run(), { text: <small>H</small> }, on?.h3)}
          <i />
          {tool('Bold', () => chain().toggleBold().run(), { text: <b>B</b> }, on?.bold)}
          {tool('Italic', () => chain().toggleItalic().run(), { text: <em>I</em> }, on?.italic)}
          {tool('Underline', () => chain().toggleUnderline().run(), { text: <u>U</u> }, on?.underline)}
          {tool('Link', openLink, { icon: 'link' }, on?.link)}
          <i />
          {tool('Bullet list', () => chain().toggleBulletList().run(), { icon: 'list' }, on?.bullets)}
          {tool('Numbered list', () => chain().toggleOrderedList().run(), { text: '1.' }, on?.numbers)}
          {tool('Key point', () => chain().toggleCallout('key').run(), { icon: 'warning' }, on?.callout)}
          {tool('Table', () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), { icon: 'table' }, on?.table, on?.table)}
          <label title="Picture">
            <AppIcon name="picture" size={20} />
            <span className="mu-visually-hidden">Add a picture</span>
            <input
              type="file"
              className="mu-visually-hidden"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(event) => {
                files.current([...(event.target.files ?? [])]);
                event.target.value = '';
              }}
            />
          </label>
          <label title="PDF handout">
            <AppIcon name="pdf" size={20} />
            <span className="mu-visually-hidden">Attach a PDF</span>
            <input
              type="file"
              className="mu-visually-hidden"
              accept="application/pdf"
              onChange={(event) => {
                files.current([...(event.target.files ?? [])]);
                event.target.value = '';
              }}
            />
          </label>
          <i />
          {tool('Undo', () => chain().undo().run(), { text: '↶' }, false, !on?.canUndo)}
          {tool('Redo', () => chain().redo().run(), { text: '↷' }, false, !on?.canRedo)}
        </div>

        {link !== null ? (
          <div className="rich-bar">
            <label htmlFor={`${id}link`}>Link to</label>
            <input
              id={`${id}link`}
              autoFocus
              value={link}
              placeholder="nice.org.uk/guidance"
              onChange={(event) => setLink(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  saveLink();
                } else if (event.key === 'Escape') setLink(null);
              }}
            />
            <button type="button" onClick={saveLink}>
              {link.trim() || !on?.link ? 'Add link' : 'Remove link'}
            </button>
            <button type="button" onClick={() => setLink(null)}>
              Cancel
            </button>
          </div>
        ) : on?.image !== null && on?.image !== undefined ? (
          <div className="rich-bar">
            <label htmlFor={`${id}alt`}>What it shows</label>
            <input id={`${id}alt`} value={on.image} placeholder="ECG with ST elevation in leads II, III and aVF" onChange={(event) => editor?.commands.updateAttributes('image', { alt: event.target.value })} />
            <button type="button" onClick={() => chain().deleteSelection().run()}>
              Remove
            </button>
          </div>
        ) : on?.table ? (
          <div className="rich-bar">
            <button type="button" onClick={() => chain().addRowAfter().run()}>
              Add row
            </button>
            <button type="button" onClick={() => chain().addColumnAfter().run()}>
              Add column
            </button>
            <button type="button" onClick={() => chain().deleteRow().run()}>
              Delete row
            </button>
            <button type="button" onClick={() => chain().deleteColumn().run()}>
              Delete column
            </button>
            <button type="button" onClick={() => chain().deleteTable().run()}>
              Delete table
            </button>
          </div>
        ) : null}

        <EditorContent editor={editor} />

        {slash && found.length ? (
          <ul className="rich-menu" role="listbox" aria-label="Add a block" style={{ top: slash.top, left: Math.max(0, slash.left) }}>
            {found.map((block, index) => (
              <li key={block.name} role="option" aria-selected={index === pick} onMouseEnter={() => setPick(index)} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(block)}>
                <strong>{block.name}</strong>
                {block.hint}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {note ? (
        <p className={`rich-note ${note.isError ? 'is-error' : ''}`} role={note.isError ? 'alert' : 'status'}>
          {note.text}
        </p>
      ) : null}
    </div>
  );
}
