/**
 * Finds $TICKERs (cashtags) in page text and in X's cashtag links.
 *
 * A ticker only becomes a pet once it resolves to exactly one mint (see
 * resolve/book.ts); many tokens share a symbol, so guessing is never done.
 */
export interface FoundTicker {
  /** Upper-cased, without the dollar sign. */
  symbol: string;
  index: number;
  length: number;
}

// `$` then a letter, up to 10 characters. Not after a word or another `$`, so "US$5" and "$$" stay out.
const TICKER_RE = /(?<![\w$])\$([A-Za-z][A-Za-z0-9]{0,9})(?![\w$])/g;

/** Cashtags that are money or chains, not long-tail tokens. */
const NOT_TOKENS = new Set(['USD', 'USDC', 'USDT', 'EUR', 'GBP', 'SOL', 'BTC', 'ETH', 'CAD', 'AUD', 'JPY', 'PHP']);

export const normalizeSymbol = (s: string) => s.replace(/^\$+/, '').trim().toUpperCase();

export function findTickers(text: string): FoundTicker[] {
  const out: FoundTicker[] = [];
  for (const m of text.matchAll(TICKER_RE)) {
    const symbol = normalizeSymbol(m[1]);
    if (symbol.length < 2 || NOT_TOKENS.has(symbol)) continue;
    out.push({ symbol, index: m.index, length: m[0].length });
  }
  return out;
}

/** The ticker an X cashtag link searches for (`/search?q=%24BONK&src=cashtag_click`). */
export function tickerFromHref(href: string, base = 'https://x.com'): string | null {
  let url: URL;
  try {
    url = new URL(href, base);
  } catch {
    return null;
  }
  if (!url.pathname.endsWith('/search')) return null;
  const q = url.searchParams.get('q') ?? '';
  const found = findTickers(q);
  return found.length === 1 && found[0].length === q.trim().length ? found[0].symbol : null;
}
