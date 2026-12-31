/** Rules for the few things players can type. Text is also always shown as plain text, never as HTML. */
export const NAME_LIMIT = 24;
export const MESSAGE_LIMIT = 400;

const NOT_ALLOWED_IN_NAMES = /[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f .,'’&()-]/gu;
const INVISIBLE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;

const limit = (text: string, max: number): string => [...text].slice(0, max).join('').trim();

/** A first name or nickname: letters of any language, spaces and simple marks. Never a link. */
export function cleanName(input: string | null | undefined): string {
  if (!input) return '';
  const text = input
    .normalize('NFC')
    .replace(INVISIBLE, '')
    .replace(NOT_ALLOWED_IN_NAMES, ' ')
    .replace(/\.(?=\S)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return limit(text, NAME_LIMIT);
}

/** A short message for the author: plain text with at most a few line breaks. */
export function cleanMessage(input: string | null | undefined): string {
  if (!input) return '';
  const text = input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(INVISIBLE, '')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return limit(text, MESSAGE_LIMIT);
}
