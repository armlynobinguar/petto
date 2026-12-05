/**
 * Post length as X counts it (twitter-text v3 rules), so a share post never
 * gets cut off or refused.
 *
 * - Most Latin, Greek, Cyrillic and common punctuation count 1.
 * - Everything else (CJK, most symbols) counts 2.
 * - An emoji counts 2, however many code points it is built from.
 * - Every link counts 23, whatever its real length, because X shortens it.
 */
export const X_MAX_LENGTH = 280;
export const X_URL_LENGTH = 23;

/** Code point ranges that count 1. Everything outside them counts 2. */
const LIGHT_RANGES: [number, number][] = [
  [0x0000, 0x10ff],
  [0x2000, 0x200d],
  [0x2010, 0x201f],
  [0x2032, 0x2037],
];

const URL_RE = /https?:\/\/[^\s]+/g;
const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' });

function codePointWeight(cp: number): number {
  return LIGHT_RANGES.some(([lo, hi]) => cp >= lo && cp <= hi) ? 1 : 2;
}

function textWeight(text: string): number {
  let n = 0;
  for (const { segment } of segmenter.segment(text)) {
    if (EMOJI_RE.test(segment)) {
      n += 2;
      continue;
    }
    for (const ch of segment) n += codePointWeight(ch.codePointAt(0)!);
  }
  return n;
}

/** Weighted length of a post, as X shows it in the composer. */
export function xLength(text: string): number {
  let n = 0;
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    n += textWeight(text.slice(last, m.index)) + X_URL_LENGTH;
    last = m.index + m[0].length;
  }
  return n + textWeight(text.slice(last));
}

/** Characters left before X's limit; negative when the post is too long. */
export const xRemaining = (text: string) => X_MAX_LENGTH - xLength(text);
