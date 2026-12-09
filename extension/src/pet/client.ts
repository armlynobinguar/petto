import { isSolanaAddress } from '../../../src/nft/address';
import { BadPetError, summarize, type PetSummary } from './summary';

/**
 * Talks to Petto's public endpoints from the extension's service worker.
 *
 * Every site's badges share this one client, so a token seen on ten tabs is
 * fetched once. It is careful with the API: answers are cached, at most a few
 * requests run at once, slow requests are cut off, and a rate limit pauses
 * every request until the server's `retry-after` has passed. While paused or
 * failing it serves the last pet it saw, marked stale, so badges keep working.
 */
export type Lookup =
  | { status: 'ok'; pet: PetSummary; stale?: boolean }
  /** Not a traded token (a wallet, a program, or no market data). */
  | { status: 'none' }
  /** Rate limited; try again after `retryAt` (ms since epoch). */
  | { status: 'busy'; retryAt: number }
  /** Slow, offline or a server error. */
  | { status: 'error'; message: string };

export interface ClientOptions {
  /** The Petto site, e.g. https://playpetto.xyz. */
  origin: string;
  fetch?: typeof fetch;
  now?: () => number;
  timeoutMs?: number;
  maxConcurrent?: number;
}

/** How long each kind of answer is kept, in ms. Pets match the edge cache; 'none' rarely changes. */
export const TTL = { ok: 60_000, none: 30 * 60_000, error: 20_000, pool: 24 * 3600_000, trending: 10 * 60_000, stale: 30 * 60_000 } as const;
const DEFAULT_RETRY_S = 30;
const MAX_RETRY_S = 300;

interface Entry<T> {
  value: T;
  at: number;
  ttl: number;
}

export interface TrendingToken {
  symbol: string;
  mint: string;
}

export class PetClient {
  private readonly origin: string;
  private readonly fetchFn: typeof fetch;
  private readonly now: () => number;
  private readonly timeoutMs: number;
  private readonly maxConcurrent: number;
  private readonly pets = new Map<string, Entry<Lookup>>();
  private readonly lastGood = new Map<string, { pet: PetSummary; at: number }>();
  private readonly pools = new Map<string, Entry<string | null>>();
  private trendingCache: Entry<TrendingToken[]> | null = null;
  private readonly inflight = new Map<string, Promise<unknown>>();
  private running = 0;
  private readonly queue: (() => void)[] = [];
  /** No request leaves before this time (ms) after a rate limit. */
  private pausedUntil = 0;

  constructor(opts: ClientOptions) {
    this.origin = new URL(opts.origin).origin;
    this.fetchFn = opts.fetch ?? ((...a) => fetch(...a));
    this.now = opts.now ?? Date.now;
    this.timeoutMs = opts.timeoutMs ?? 8000;
    this.maxConcurrent = opts.maxConcurrent ?? 3;
  }

  /** The pet for a mint. Never throws. */
  async pet(mint: string): Promise<Lookup> {
    if (!isSolanaAddress(mint)) return { status: 'none' };
    const hit = this.fresh(this.pets.get(mint));
    if (hit) return hit;
    if (this.now() < this.pausedUntil) return this.fallback(mint, { status: 'busy', retryAt: this.pausedUntil });
    return this.once(`pet:${mint}`, async () => {
      const result = await this.loadPet(mint);
      const ttl = result.status === 'ok' ? TTL.ok : result.status === 'none' ? TTL.none : result.status === 'error' ? TTL.error : 0;
      if (ttl) this.pets.set(mint, { value: result, at: this.now(), ttl });
      if (result.status === 'ok') this.lastGood.set(mint, { pet: result.pet, at: this.now() });
      return this.fallback(mint, result);
    });
  }

  /** The base token of a Solana pool (DEX pair), or null if it isn't one. */
  async poolMint(pool: string): Promise<string | null> {
    if (!isSolanaAddress(pool)) return null;
    const hit = this.pools.get(pool);
    if (hit && this.now() - hit.at < hit.ttl) return hit.value;
    if (this.now() < this.pausedUntil) return null;
    return this.once(`pool:${pool}`, async () => {
      const res = await this.get(`/api/cg/onchain/networks/solana/pools/${pool}`);
      if (res.kind === 'json') {
        const mint = baseMintOf(res.json);
        this.pools.set(pool, { value: mint, at: this.now(), ttl: TTL.pool });
        return mint;
      }
      if (res.kind === 'status' && res.status === 404) this.pools.set(pool, { value: null, at: this.now(), ttl: TTL.pool });
      return null;
    });
  }

  /** Today's trending Solana tokens, used to resolve $TICKERs. Empty when unavailable. */
  async trending(): Promise<TrendingToken[]> {
    const c = this.trendingCache;
    if (c && this.now() - c.at < c.ttl) return c.value;
    if (this.now() < this.pausedUntil) return c?.value ?? [];
    return this.once('trending', async () => {
      // Same query as the app, so both share the edge cache.
      const res = await this.get('/api/cg/onchain/networks/solana/trending_pools?include=base_token%2Cquote_token');
      if (res.kind !== 'json') return c?.value ?? [];
      const list = trendingTokens(res.json);
      this.trendingCache = { value: list, at: this.now(), ttl: TTL.trending };
      return list;
    });
  }

  private fresh(e: Entry<Lookup> | undefined): Lookup | null {
    return e && this.now() - e.at < e.ttl ? e.value : null;
  }

  /** A failed lookup falls back to the last pet seen, if it is recent enough. */
  private fallback(mint: string, result: Lookup): Lookup {
    if (result.status !== 'busy' && result.status !== 'error') return result;
    const good = this.lastGood.get(mint);
    return good && this.now() - good.at < TTL.stale ? { status: 'ok', pet: good.pet, stale: true } : result;
  }

  private async loadPet(mint: string): Promise<Lookup> {
    const res = await this.get(`/api/pet/${mint}`);
    if (res.kind === 'json') {
      try {
        return { status: 'ok', pet: summarize(res.json, this.origin) };
      } catch (e) {
        return e instanceof BadPetError ? { status: 'none' } : { status: 'error', message: 'Unreadable answer' };
      }
    }
    if (res.kind === 'busy') return { status: 'busy', retryAt: this.pausedUntil };
    if (res.kind === 'status')
      return res.status === 400 || res.status === 404 ? { status: 'none' } : { status: 'error', message: `Petto answered ${res.status}` };
    return { status: 'error', message: res.message };
  }

  /** One request per key at a time: a second caller waits for the first answer. */
  private once<T>(key: string, run: () => Promise<T>): Promise<T> {
    const existing = this.inflight.get(key) as Promise<T> | undefined;
    if (existing) return existing;
    const p = this.limited(run).finally(() => this.inflight.delete(key));
    this.inflight.set(key, p);
    return p;
  }

  private async limited<T>(run: () => Promise<T>): Promise<T> {
    if (this.running >= this.maxConcurrent) await new Promise<void>((r) => this.queue.push(r));
    this.running++;
    try {
      return await run();
    } finally {
      this.running--;
      this.queue.shift()?.();
    }
  }

  private async get(
    path: string,
  ): Promise<{ kind: 'json'; json: unknown } | { kind: 'status'; status: number } | { kind: 'busy' } | { kind: 'failed'; message: string }> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await this.fetchFn(`${this.origin}${path}`, { signal: ctrl.signal, headers: { accept: 'application/json' } });
      if (res.status === 429 || (res.status === 503 && res.headers.has('retry-after'))) {
        this.pause(res.headers.get('retry-after'));
        return { kind: 'busy' };
      }
      if (!res.ok) return { kind: 'status', status: res.status };
      return { kind: 'json', json: await res.json() };
    } catch (e) {
      return { kind: 'failed', message: ctrl.signal.aborted ? 'Petto is slow to answer' : e instanceof Error ? e.message : 'Network error' };
    } finally {
      clearTimeout(timer);
    }
  }

  private pause(retryAfter: string | null) {
    const s = Number(retryAfter);
    const secs = Number.isFinite(s) && s > 0 ? Math.min(s, MAX_RETRY_S) : DEFAULT_RETRY_S;
    this.pausedUntil = Math.max(this.pausedUntil, this.now() + secs * 1000);
  }
}

const mintOf = (id: unknown) => (typeof id === 'string' ? id.replace(/^solana_/, '') : '');

/** The base token of a CoinGecko pool answer. */
export function baseMintOf(json: unknown): string | null {
  const rel = (json as { data?: { relationships?: { base_token?: { data?: { id?: unknown } } } } })?.data?.relationships?.base_token?.data;
  const mint = mintOf(rel?.id);
  return isSolanaAddress(mint) ? mint : null;
}

/** Symbol and mint of each trending token, from a trending-pools answer with its tokens included. */
export function trendingTokens(json: unknown): TrendingToken[] {
  const included = (json as { included?: { type?: string; attributes?: { address?: unknown; symbol?: unknown } }[] })?.included;
  if (!Array.isArray(included)) return [];
  const out: TrendingToken[] = [];
  for (const i of included) {
    const mint = i?.attributes?.address;
    const symbol = i?.attributes?.symbol;
    if (i?.type === 'token' && isSolanaAddress(mint) && typeof symbol === 'string' && symbol)
      out.push({ symbol: symbol.replace(/^\$+/, '').toUpperCase(), mint });
  }
  return out;
}
