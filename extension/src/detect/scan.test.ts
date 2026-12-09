import { describe, expect, it } from 'vitest';
import { hitsIn, skipElement, type ElementLike } from './scan';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

const el = (tagName: string, attrs: Record<string, string> = {}, parent: ElementLike | null = null): ElementLike => ({
  tagName,
  getAttribute: (n) => attrs[n] ?? null,
  parentElement: parent,
});

describe('hitsIn', () => {
  it('plans a badge after each mint and ticker, in order', () => {
    const text = `$BONK CA ${BONK} then $WIF`;
    expect(hitsIn(text)).toEqual([
      { kind: 'ticker', symbol: 'BONK', end: 5 },
      { kind: 'mint', mint: BONK, end: 9 + BONK.length },
      { kind: 'ticker', symbol: 'WIF', end: text.length },
    ]);
  });

  it('ignores short and plain text', () => {
    expect(hitsIn('gm')).toEqual([]);
    expect(hitsIn('nothing to see here, $5 only')).toEqual([]);
  });
});

describe('skipElement', () => {
  it('reads normal text', () => {
    const body = el('BODY');
    expect(skipElement(el('SPAN', {}, el('DIV', {}, body)))).toBe(false);
    expect(skipElement(null)).toBe(false);
  });

  it('leaves editors, form fields, scripts and Petto alone', () => {
    expect(skipElement(el('SPAN', {}, el('DIV', { contenteditable: 'true' })))).toBe(true);
    expect(skipElement(el('DIV', { role: 'textbox' }))).toBe(true);
    expect(skipElement(el('TEXTAREA'))).toBe(true);
    expect(skipElement(el('script'))).toBe(true);
    expect(skipElement(el('SPAN', {}, el('PETTO-BADGE')))).toBe(true);
    expect(skipElement({ ...el('DIV'), isContentEditable: true })).toBe(true);
    expect(skipElement(el('SPAN', { 'aria-hidden': 'true' }))).toBe(true);
  });
});
