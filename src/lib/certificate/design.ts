import type { CertificateData } from '@/lib/data/learning';
import { qrSquares } from './qr';

/**
 * The certificate as plain shapes and lines of text on an A4 landscape page.
 * The web page and the PDF both draw from this, so they always match.
 */
export const PAGE = { width: 842, height: 595, panel: 566 };
export const INK = { ink: '#0c2b2c', soft: '#48605f', teal: '#0b7a71', deep: '#0b4f4b', rule: '#b9cbc9', mint: '#8fdcd2', pale: '#cfe3e0', white: '#ffffff' };
export const LOGO = { x: 48, y: 44, width: 131, height: 40 };
/** Where the hairline heart sits on the panel. Its own drawing is 373 by 480. */
export const HEART = { x: PAGE.panel + 41, y: 40, scale: 0.52 };

export interface TextLine {
  text: string;
  x: number;
  y: number;
  size: number;
  weight: 300 | 500;
  colour: string;
}

export interface CertificateDesign {
  lines: TextLine[];
  trace: string;
  traceOnPanel: string;
  /** One path of squares, or null when the certificate has no link yet. */
  qr: { path: string; x: number; y: number; size: number } | null;
}

// Letter widths of the certificate font, space to ~, in hundredths of the type size.
const WIDTHS: Record<TextLine['weight'], string> = {
  300: '2324356465847818333331601939183861345457615860545960181960606052936969777462618178243966558977816683706460737097686562353735604521606056605331585922225322965959606035503459516853514938273860',
  500: '2225396666857819353531602140204162385658635962566062202160606054917270777563628178274069569078816683716562737299726963364036604625626257625532606125255725966160626238523761547458545140284060',
};

function widthOf(text: string, size: number, weight: TextLine['weight']): number {
  let total = 0;
  for (const letter of text.normalize('NFD').replace(/\p{M}/gu, '')) {
    const at = letter.charCodeAt(0) - 32;
    total += at >= 0 && at < 95 ? Number(WIDTHS[weight].slice(at * 2, at * 2 + 2)) : 75;
  }
  return (total / 100) * size;
}

/** Cuts a word that is wider than the whole column into pieces that fit. */
function pieces(word: string, size: number, weight: TextLine['weight'], width: number): string[] {
  if (widthOf(word, size, weight) <= width) return [word];
  return [...word].reduce<string[]>((parts, letter) => {
    const last = parts[parts.length - 1] ?? '';
    return parts.length && widthOf(last + letter, size, weight) <= width ? [...parts.slice(0, -1), last + letter] : [...parts, letter];
  }, []);
}

function wrap(text: string, size: number, weight: TextLine['weight'], width: number): string[] {
  const words = text.split(/\s+/).flatMap((word) => pieces(word, size, weight, width));
  return words.reduce<string[]>((rows, word) => {
    const joined = rows.length ? `${rows[rows.length - 1]} ${word}` : word;
    if (!rows.length || widthOf(joined, size, weight) > width) return [...rows, word];
    return [...rows.slice(0, -1), joined];
  }, []);
}

/** The biggest type that fits the column. Each option is a size and how many rows it may use. */
function fit(text: string, weight: TextLine['weight'], width: number, options: [size: number, rows: number][]): { rows: string[]; size: number } {
  for (const [size, most] of options) {
    const rows = wrap(text, size, weight, width);
    if (rows.length <= most) return { rows, size };
  }
  // Far longer than any real name or title. Keep the page tidy rather than spill over it.
  const [size, most] = options[options.length - 1];
  return { rows: wrap(text, size, weight, width).slice(0, most), size };
}

const GREEK: Record<string, string> = { µ: 'micro', α: 'alpha', β: 'beta', γ: 'gamma', δ: 'delta', μ: 'micro', '≥': 'at least ', '≤': 'at most ' };
const CAN_PRINT = /^[\u0020-\u007e\u00a0-\u00ac\u00ae-\u00b4\u00b6-\u0131\u0134-\u0137\u0139-\u0148\u014a-\u014d\u0150-\u017e\u0218-\u021b\u2013\u2014\u2018-\u201d\u2022\u2026]+$/;

/** The PDF font covers Latin letters with accents. Other scripts would print as gaps. */
export const canPrintName = (name: string): boolean => CAN_PRINT.test(name.trim());

const printable = (text: string): string =>
  [...text.replace(/[αβγδμµ≥≤]/g, (letter) => GREEK[letter])]
    .filter((letter) => CAN_PRINT.test(letter))
    .join('')
    .trim();

/** A heart trace with one beat for every lesson finished, split where it crosses on to the dark panel. */
function trace(beats: number): [string, string] {
  const base = 414;
  const from = 48;
  const to = PAGE.panel - 30;
  const count = Math.min(Math.max(beats, 1), 16);
  const step = (to - from) / count;
  const width = Math.min(step, 62);
  const beat = (x: number): string => {
    const at = (share: number, rise: number): string => `L${(x + width * share).toFixed(1)} ${(base - rise).toFixed(1)}`;
    return [at(0.18, 0), at(0.25, 5), at(0.32, 0), at(0.4, 0), at(0.44, -5), at(0.5, 34), at(0.57, -11), at(0.62, 0), at(0.7, 0), at(0.78, 8), at(0.87, 0)].join('');
  };
  const beating = Array.from({ length: count }, (_, i) => beat(from + step * i + (step - width) / 2)).join('');
  return [`M0 ${base}${beating}L${PAGE.panel} ${base}`, `M${PAGE.panel} ${base}L${PAGE.width} ${base}`];
}

export function formatCertificateDate(value: string): string {
  return new Date(value).toLocaleDateString('en-GB', { timeZone: 'Europe/London', day: 'numeric', month: 'long', year: 'numeric' });
}

export function designCertificate(data: CertificateData, shareUrl?: string): CertificateDesign {
  const left = LOGO.x;
  const width = PAGE.panel - left - 40;
  const lines: TextLine[] = [];
  let y = 148;
  const add = (text: string, size: number, weight: TextLine['weight'], colour: string, x = left): void => void lines.push({ text, x, y, size, weight, colour });

  add('Certificate of completion', 15, 500, INK.teal);
  const name = fit(data.userName.trim(), 300, width, [[50, 1], [44, 1], [38, 1], [36, 2], [28, 2], [20, 3], [15, 4]]);
  y += name.size * 0.72 + 24;
  name.rows.forEach((row, index) => {
    if (index) y += name.size * 1.12;
    add(row, name.size, 300, INK.ink);
  });
  y += 34;
  add(data.kind === 'course' ? 'has finished every module and passed the final quiz in' : data.quizzes ? 'has finished every lesson and passed every quiz in' : 'has finished every lesson in', 13, 300, INK.soft);
  const title = fit(printable(data.title) || `a MedUni ${data.kind}`, 500, width, [[24, 1], [22, 2], [17, 3], [13, 4]]);
  y += title.size + 10;
  title.rows.forEach((row, index) => {
    if (index) y += title.size * 1.25;
    add(row, title.size, 500, INK.ink);
  });

  const facts: [string, string, number][] = [
    ['Completed', formatCertificateDate(data.certifiedAt), left],
    ['Lessons finished', String(data.lessons), left + 178],
    ['Certificate number', data.number, left + 318],
  ];
  for (const [label, value, x] of facts) {
    y = 494;
    add(label, 10.5, 300, INK.soft, x);
    y = 513;
    add(value, 14, 500, INK.ink, x);
  }

  const squares = shareUrl ? qrSquares(shareUrl) : null;
  const size = 82;
  const qrX = PAGE.panel + 32;
  if (squares && shareUrl) {
    const text = qrX + size + 22;
    y = 482;
    add('Check this certificate', 11.5, 500, INK.white, text);
    y = 500;
    add('Scan the code to see it', 10.5, 300, INK.pale, text);
    y = 515;
    add('on the MedUni website', 10.5, 300, INK.pale, text);
  } else {
    y = 500;
    add('Issued by MedUni', 12, 500, INK.white, qrX);
  }
  const dot = size / 37;
  const [onPaper, onPanel] = trace(data.lessons);
  return {
    lines,
    trace: onPaper,
    traceOnPanel: onPanel,
    qr: squares && {
      path: squares.flatMap((row, r) => row.map((dark, c) => (dark ? `M${(c * dot).toFixed(2)} ${(r * dot).toFixed(2)}h${dot.toFixed(2)}v${dot.toFixed(2)}h-${dot.toFixed(2)}z` : ''))).join(''),
      x: qrX,
      y: 454,
      size,
    },
  };
}
