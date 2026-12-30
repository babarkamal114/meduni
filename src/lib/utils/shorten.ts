/**
 * The start of a text, cut between words and ended with "…". Null when it is short enough to show whole.
 * A cut that would hide only a few words is not worth making, so those texts count as short.
 */
export function shorten(text: string, max = 130): string | null {
  const plain = text.replace(/\s+/g, ' ').trim();
  if (plain.length <= max * 1.25) return null;
  const cut = plain.slice(0, max + 1);
  const end = cut.lastIndexOf(' ');
  return `${cut.slice(0, end > max / 2 ? end : max).replace(/[\s.,;:!?–—-]+$/, '')}…`;
}
