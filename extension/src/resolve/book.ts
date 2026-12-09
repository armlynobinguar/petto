import { isSolanaAddress } from '../../../src/nft/address';
import { normalizeSymbol } from '../detect/tickers';

/**
 * Turns $TICKERs into mints, only when the answer is unambiguous.
 *
 * Anyone can launch a token called $BONK, so sources are tried from the most
 * to the least trusted, and the first source that knows the symbol decides.
 * If that source knows two mints for it, the ticker stays unresolved: a
 * wrong pet is worse than no pet.
 */
export type Source = 'watchlist' | 'known' | 'page' | 'trending';
export const SOURCES: Source[] = ['watchlist', 'known', 'page', 'trending'];

export interface Entry {
  symbol: string;
  mint: string;
}

/** Long-standing Solana tokens whose cashtags are everywhere. */
export const KNOWN: Entry[] = [
  { symbol: 'BONK', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
  { symbol: 'WIF', mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm' },
  { symbol: 'JUP', mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  { symbol: 'POPCAT', mint: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr' },
  { symbol: 'JTO', mint: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL' },
  { symbol: 'PYTH', mint: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3' },
  { symbol: 'RAY', mint: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R' },
];

export class TickerBook {
  private readonly bySource = new Map<Source, Map<string, Set<string>>>(SOURCES.map((s) => [s, new Map()]));

  constructor(known: Entry[] = KNOWN) {
    this.add('known', known);
  }

  /** Adds symbols to a source. Invalid mints and empty symbols are ignored. */
  add(source: Source, entries: Entry[]): this {
    const table = this.bySource.get(source)!;
    for (const e of entries) {
      const symbol = normalizeSymbol(e.symbol);
      if (!symbol || !isSolanaAddress(e.mint)) continue;
      const set = table.get(symbol) ?? new Set();
      set.add(e.mint);
      table.set(symbol, set);
    }
    return this;
  }

  /** Replaces everything a source knows (e.g. a new trending list). */
  replace(source: Source, entries: Entry[]): this {
    this.bySource.get(source)!.clear();
    return this.add(source, entries);
  }

  /** The one mint a symbol means, and which source said so; null when unknown or ambiguous. */
  resolve(symbol: string): { mint: string; source: Source } | null {
    const key = normalizeSymbol(symbol);
    for (const source of SOURCES) {
      const mints = this.bySource.get(source)!.get(key);
      if (!mints) continue;
      if (mints.size !== 1) return null;
      return { mint: [...mints][0], source };
    }
    return null;
  }
}
