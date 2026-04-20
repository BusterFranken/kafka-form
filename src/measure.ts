import { prepareWithSegments, measureNaturalWidth } from '@chenglou/pretext';
import type { PreparedTextWithSegments } from '@chenglou/pretext';

export const FONT = '16px "Courier New", Courier, monospace';
export const LINE_HEIGHT = 20;

const prepCache = new Map<string, PreparedTextWithSegments>();

function prep(text: string): PreparedTextWithSegments {
  let p = prepCache.get(text);
  if (!p) {
    p = prepareWithSegments(text, FONT, { whiteSpace: 'pre-wrap' });
    prepCache.set(text, p);
  }
  return p;
}

export function prefixWidth(s: string): number {
  if (!s) return 0;
  return measureNaturalWidth(prep(s));
}

export type WordBounds = { text: string; start: number; end: number; xLeft: number; xRight: number };

export function walkWords(sentence: string): WordBounds[] {
  const out: WordBounds[] = [];
  let i = 0;
  while (i < sentence.length) {
    while (i < sentence.length && sentence[i] === ' ') i++;
    const start = i;
    while (i < sentence.length && sentence[i] !== ' ') i++;
    const end = i;
    if (start === end) break;
    out.push({
      text: sentence.slice(start, end),
      start,
      end,
      xLeft: prefixWidth(sentence.slice(0, start)),
      xRight: prefixWidth(sentence.slice(0, end)),
    });
  }
  return out;
}

export function clearMeasureCache() {
  prepCache.clear();
}

export type CharBox = { ch: string; xOffset: number; width: number };

export function splitIntoChars(text: string): CharBox[] {
  const out: CharBox[] = [];
  let prev = 0;
  for (let i = 0; i < text.length; i++) {
    const end = i + 1;
    const cur = prefixWidth(text.slice(0, end));
    out.push({ ch: text[i], xOffset: prev, width: cur - prev });
    prev = cur;
  }
  return out;
}
