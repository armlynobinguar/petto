import { describe, expect, it } from 'vitest';
import { findTickers, normalizeSymbol, tickerFromHref } from './tickers';

const symbols = (t: string) => findTickers(t).map((f) => f.symbol);

describe('findTickers', () => {
  it('finds cashtags with their positions', () => {
    expect(findTickers('aping $BONK now')).toEqual([{ symbol: 'BONK', index: 6, length: 5 }]);
    expect(symbols('$wif and $Popcat, also ($JUP)')).toEqual(['WIF', 'POPCAT', 'JUP']);
  });

  it('ignores prices, money and chains', () => {
    expect(symbols('up $5 to $1.2M, US$40')).toEqual([]);
    expect(symbols('$SOL $USDC $usd $BTC')).toEqual([]);
  });

  it('ignores dollars inside words, doubled dollars and too-long tags', () => {
    expect(symbols('foo$BONK $$BONK $ABCDEFGHIJKL')).toEqual([]);
    expect(symbols('$A')).toEqual([]);
  });

  it('normalizes symbols', () => {
    expect(normalizeSymbol('$$bonk ')).toBe('BONK');
  });
});

describe('tickerFromHref', () => {
  it("reads X's cashtag links", () => {
    expect(tickerFromHref('/search?q=%24BONK&src=cashtag_click')).toBe('BONK');
    expect(tickerFromHref('https://x.com/search?q=%24wif')).toBe('WIF');
  });

  it('ignores other searches and links', () => {
    expect(tickerFromHref('/search?q=bonk')).toBeNull();
    expect(tickerFromHref('/search?q=%24BONK%20%24WIF')).toBeNull();
    expect(tickerFromHref('/BONK')).toBeNull();
    expect(tickerFromHref('/search?q=%24SOL')).toBeNull();
  });
});
