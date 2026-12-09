import { ask as askWorker, type Answers, type Message } from '../messages';
import type { Lookup } from '../pet/client';
import { LIMITS } from '../detect/scan';
import type { TickerBook } from '../resolve/book';

type Ask = <T extends Message>(m: T) => Promise<Answers[T['type']] | null>;

/**
 * The pets on one page. Each mint is asked for once per page (the service
 * worker caches across pages too), at most LIMITS.lookups mints a page, and
 * every pet that loads teaches the ticker book its symbol, so a later $TICKER
 * on the same page finds it.
 */
export class PagePets {
  private readonly asked = new Map<string, Promise<Lookup | null>>();
  private trendingLoad: Promise<void> | null = null;

  constructor(
    private readonly book: TickerBook,
    private readonly ask: Ask = askWorker,
  ) {}

  get(mint: string): Promise<Lookup | null> {
    const known = this.asked.get(mint);
    if (known) return known;
    if (this.asked.size >= LIMITS.lookups) return Promise.resolve(null);
    const p = this.ask({ type: 'pet', mint }).then((r) => {
      if (r?.status === 'ok' && r.pet.symbol) this.book.add('page', [{ symbol: r.pet.symbol, mint }]);
      // Failures may be retried later; only answers that settle it stay.
      if (!r || r.status === 'busy' || r.status === 'error') this.asked.delete(mint);
      return r;
    });
    this.asked.set(mint, p);
    return p;
  }

  /** Asks again, e.g. after a rate limit has passed. */
  refresh(mint: string): Promise<Lookup | null> {
    this.asked.delete(mint);
    return this.get(mint);
  }

  /** The mint a $TICKER means, loading today's trending tokens the first time one isn't known. */
  async resolveTicker(symbol: string): Promise<string | null> {
    const hit = this.book.resolve(symbol);
    if (hit) return hit.mint;
    this.trendingLoad ??= this.ask({ type: 'trending' }).then((list) => {
      if (list) this.book.replace('trending', list);
    });
    await this.trendingLoad;
    return this.book.resolve(symbol)?.mint ?? null;
  }

  /** The base token of a DEX pair. */
  poolMint(pool: string): Promise<string | null> {
    return this.ask({ type: 'pool', pool });
  }
}
