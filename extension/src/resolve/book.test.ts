import { describe, expect, it } from 'vitest';
import { isSolanaAddress } from '../../../src/nft/address';
import { KNOWN, TickerBook } from './book';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const FAKE_BONK = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const A = '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr';
const B = 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3';

describe('TickerBook', () => {
  it('knows the long-standing tokens out of the box', () => {
    expect(new TickerBook().resolve('$bonk')).toEqual({ mint: BONK, source: 'known' });
    for (const k of KNOWN) expect(isSolanaAddress(k.mint)).toBe(true);
    expect(new Set(KNOWN.map((k) => k.symbol)).size).toBe(KNOWN.length);
  });

  it('lets a trusted source win over trending copycats', () => {
    const book = new TickerBook().add('trending', [{ symbol: 'BONK', mint: FAKE_BONK }]);
    expect(book.resolve('BONK')).toEqual({ mint: BONK, source: 'known' });
  });

  it("puts the user's own watchlist first", () => {
    const book = new TickerBook().add('watchlist', [{ symbol: 'bonk', mint: FAKE_BONK }]);
    expect(book.resolve('BONK')).toEqual({ mint: FAKE_BONK, source: 'watchlist' });
  });

  it('resolves pets already seen on the page, then trending ones', () => {
    const book = new TickerBook([]).add('trending', [{ symbol: 'CAT', mint: A }]);
    expect(book.resolve('CAT')).toEqual({ mint: A, source: 'trending' });
    book.add('page', [{ symbol: 'CAT', mint: B }]);
    expect(book.resolve('CAT')).toEqual({ mint: B, source: 'page' });
  });

  it('refuses to guess between two tokens with the same symbol', () => {
    const book = new TickerBook([]).add('trending', [
      { symbol: 'PEPE', mint: A },
      { symbol: 'PEPE', mint: B },
    ]);
    expect(book.resolve('PEPE')).toBeNull();
    // A duplicate of the same mint is not ambiguous.
    book.replace('trending', [
      { symbol: 'PEPE', mint: A },
      { symbol: '$pepe', mint: A },
    ]);
    expect(book.resolve('PEPE')).toEqual({ mint: A, source: 'trending' });
  });

  it('ignores bad entries and unknown symbols', () => {
    const book = new TickerBook([]).add('page', [
      { symbol: '', mint: A },
      { symbol: 'X', mint: 'nope' },
    ]);
    expect(book.resolve('X')).toBeNull();
    expect(book.resolve('NOTHING')).toBeNull();
  });
});
