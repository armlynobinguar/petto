import { findMints } from './mints';
import { findTickers } from './tickers';

/**
 * Plans where badges go in a piece of page text: after each mint and each
 * $TICKER, never twice for overlapping matches. Pure, so the DOM code in the
 * content script only has to follow the plan.
 */
export type Hit = { kind: 'mint'; mint: string; end: number } | { kind: 'ticker'; symbol: string; end: number };

export function hitsIn(text: string): Hit[] {
  if (text.length < 3) return [];
  const all: (Hit & { start: number })[] = [
    ...findMints(text).map((m) => ({ kind: 'mint' as const, mint: m.address, start: m.index, end: m.index + m.length })),
    ...findTickers(text).map((t) => ({ kind: 'ticker' as const, symbol: t.symbol, start: t.index, end: t.index + t.length })),
  ].sort((a, b) => a.start - b.start);
  const out: Hit[] = [];
  let last = -1;
  for (const { start, ...hit } of all) {
    if (start < last) continue;
    out.push(hit);
    last = hit.end;
  }
  return out;
}

/** Just enough of an Element to decide whether to look inside it. */
export interface ElementLike {
  tagName: string;
  isContentEditable?: boolean;
  getAttribute(name: string): string | null;
  parentElement: ElementLike | null;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'SVG', 'CANVAS', 'IFRAME', 'TEMPLATE', 'HEAD', 'TITLE']);
/** Petto's own elements. */
export const OWN_TAGS = new Set(['PETTO-BADGE', 'PETTO-OVERLAY']);

/** True when text inside `el` must be left alone: code, form fields, editors (like X's compose box) and Petto itself. */
export function skipElement(el: ElementLike | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    const tag = e.tagName.toUpperCase();
    if (SKIP_TAGS.has(tag) || OWN_TAGS.has(tag)) return true;
    if (e.isContentEditable || e.getAttribute('contenteditable') === 'true' || e.getAttribute('role') === 'textbox') return true;
    if (e.getAttribute('aria-hidden') === 'true') return true;
  }
  return false;
}

/** Stops a page from filling itself with badges. */
export const LIMITS = { badges: 60, lookups: 40 } as const;
