const ENDINGS = 'com|net|org|info|biz|xyz|top|online|site|shop|club|live|app|link|click|bet|casino|io|co|ly|me|cc|ru|tr|cn|gl|gg|to';
const WEB = new RegExp(`https?:|www\\.|//|\\.(${ENDINGS})(?!\\p{L})`, 'iu');
const EMOJI = '[\u{1F000}-\u{1FAFF}\u{2705}\u{2728}\u{2764}\u{2B50}]';

/** The same test as looksLikeSpam, written for Postgres, so the database can search without sending every account here. */
export const SPAM_IN_POSTGRES = `https?:|www\\.|//|\\.(${ENDINGS})(?![[:alpha:]])|${EMOJI}|^.{121}`;

/** Letters from any language, with the marks that real names use. */
export function isPersonName(name: string): boolean {
  return name.length <= 80 && /^[\p{L}\p{M}][\p{L}\p{M}\s.,'’()-]*$/u.test(name) && !WEB.test(name);
}

/** Adverts typed into the name box. Stricter than "not a name", so an odd but honest name is not accused. */
export function looksLikeSpam(name: string | null): boolean {
  if (!name) return false;
  return WEB.test(name) || new RegExp(EMOJI, 'u').test(name) || name.length > 120;
}

/** What to call someone in an email. Never repeats text that is not a name. */
export function greetingName(name: string | null | undefined): string {
  const clean = name?.trim() ?? '';
  return clean && isPersonName(clean) ? clean.replace(/&/g, '&amp;').replace(/</g, '&lt;') : 'there';
}
