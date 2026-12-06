import type { TokenMarket } from '../pet/engine';

/**
 * Pure parsers for CoinGecko onchain (Solana) responses.
 *
 * No fetching or browser APIs here, so the same code runs in the browser and
 * in the server functions that build NFT metadata.
 */

// ---- Raw response shapes (only the fields we read) ----

export interface PoolAttrs {
  address: string;
  name: string;
  base_token_price_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  reserve_in_usd?: string | null;
  pool_created_at?: string | null;
  price_change_percentage?: { h1?: string | null; h24?: string | null };
  transactions?: { h24?: { buys?: number; sells?: number } };
  volume_usd?: { h24?: string | null };
}

export interface TokenAttrs {
  address: string;
  name: string;
  symbol: string;
  image_url?: string | null;
  price_usd?: string | null;
  fdv_usd?: string | null;
  market_cap_usd?: string | null;
  total_reserve_in_usd?: string | null;
  volume_usd?: { h24?: string | null };
}

export interface Resource<A> {
  id: string;
  type: string;
  attributes: A;
  relationships?: Record<string, { data?: { id: string; type: string } | { id: string; type: string }[] }>;
}

export interface Envelope<D> {
  data: D;
  included?: Resource<TokenAttrs & PoolAttrs>[];
}

const num = (v: string | number | null | undefined) => {
  const n = typeof v === 'number' ? v : parseFloat(v ?? '');
  return Number.isFinite(n) ? n : 0;
};

function fromToken(token: TokenAttrs, pool?: PoolAttrs): TokenMarket {
  return {
    address: token.address,
    symbol: (token.symbol ?? '').toUpperCase(),
    name: token.name,
    imageUrl: token.image_url && !token.image_url.includes('missing') ? token.image_url : undefined,
    priceUsd: num(token.price_usd ?? pool?.base_token_price_usd),
    change1h: num(pool?.price_change_percentage?.h1),
    change24h: num(pool?.price_change_percentage?.h24),
    volume24h: num(token.volume_usd?.h24 ?? pool?.volume_usd?.h24),
    liquidityUsd: num(token.total_reserve_in_usd ?? pool?.reserve_in_usd),
    marketCapUsd: num(token.market_cap_usd) || num(token.fdv_usd) || num(pool?.market_cap_usd) || num(pool?.fdv_usd),
    buys24h: pool?.transactions?.h24?.buys ?? 0,
    sells24h: pool?.transactions?.h24?.sells ?? 0,
    poolAddress: pool?.address,
    poolCreatedAt: pool?.pool_created_at ?? undefined,
  };
}

function firstPool(res: Resource<TokenAttrs>, included?: Resource<TokenAttrs & PoolAttrs>[]): PoolAttrs | undefined {
  const rel = res.relationships?.top_pools?.data;
  const ids = Array.isArray(rel) ? rel.map((r) => r.id) : rel ? [rel.id] : [];
  const pool = included?.find((i) => i.type === 'pool' && ids.includes(i.id));
  return pool?.attributes;
}

// ---- Pure parsers (exported for tests) ----

/** Mints that are quote currencies, never the "pet" side of a pool. */
const QUOTE_MINTS = new Set([
  'So11111111111111111111111111111111111111112', // wSOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
]);

const mintOf = (id?: string) => id?.replace(/^solana_/, '');

export function parseToken(res: Envelope<Resource<TokenAttrs>>): TokenMarket {
  return fromToken(res.data.attributes, firstPool(res.data, res.included));
}

export function parseTokens(res: Envelope<Resource<TokenAttrs>[]>): TokenMarket[] {
  return res.data.map((t) => fromToken(t.attributes, firstPool(t, res.included)));
}

/**
 * Pools → one TokenMarket per token. Uses the non-quote side of each pool
 * (some pools list SOL/USDC as the base) and keeps the first pool per token.
 */
export function parsePools(res: Envelope<Resource<PoolAttrs>[]>): TokenMarket[] {
  const tokens = new Map((res.included ?? []).filter((i) => i.type === 'token').map((i) => [i.id, i.attributes]));
  const relId = (p: Resource<PoolAttrs>, key: string) => {
    const rel = p.relationships?.[key]?.data;
    return Array.isArray(rel) ? rel[0]?.id : rel?.id;
  };
  const seen = new Set<string>();
  const out: TokenMarket[] = [];
  for (const p of res.data) {
    let id = relId(p, 'base_token');
    if (QUOTE_MINTS.has(mintOf(id) ?? '')) id = relId(p, 'quote_token');
    const token = id ? tokens.get(id) : undefined;
    if (!token || seen.has(token.address) || QUOTE_MINTS.has(token.address)) continue;
    seen.add(token.address);
    out.push(fromToken({ ...token, price_usd: null, total_reserve_in_usd: null, volume_usd: undefined, market_cap_usd: null, fdv_usd: null }, p.attributes));
  }
  return out;
}

export interface HolderInfo {
  count?: number;
  /** % of supply held by the top 10 wallets. */
  top10Pct?: number;
}

export interface TokenInfoResponse {
  data: {
    attributes: {
      holders?: {
        count?: number | null;
        distribution_percentage?: { top_10?: string | null } | null;
      } | null;
    };
  };
}

export function parseHolders(res: TokenInfoResponse): HolderInfo {
  const h = res.data.attributes.holders;
  const top10 = num(h?.distribution_percentage?.top_10);
  return { count: h?.count ?? undefined, top10Pct: top10 > 0 ? top10 : undefined };
}

/** One day of a pool's price, oldest first. Times are unix seconds at the start of the UTC day. */
export interface DailyCandle {
  t: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface OhlcvResponse {
  data: { attributes: { ohlcv_list?: (number | string)[][] | null } };
}

/** Daily candles from `pools/{pool}/ohlcv/day`, which CoinGecko sends newest first. */
export function parseDailyCandles(res: OhlcvResponse): DailyCandle[] {
  return (res.data.attributes.ohlcv_list ?? [])
    .map(([t, open, high, low, close, volume]) => ({ t: num(t), open: num(open), high: num(high), low: num(low), close: num(close), volume: num(volume) }))
    .filter((c) => c.t > 0 && c.close > 0)
    .sort((a, b) => a.t - b.t);
}

/** Holder count on one day. CoinGecko skips days it has no snapshot for. */
export interface HolderPoint {
  t: number;
  holders: number;
}

export interface HoldersChartResponse {
  data: { attributes: { token_holders_list?: [string, number | string][] | null } };
}

/** Holder counts from `tokens/{mint}/holders_chart`, oldest first, in unix seconds. */
export function parseHoldersChart(res: HoldersChartResponse): HolderPoint[] {
  return (res.data.attributes.token_holders_list ?? [])
    .map(([day, n]) => ({ t: Math.floor(Date.parse(day) / 1000), holders: num(n) }))
    .filter((p) => Number.isFinite(p.t) && p.holders > 0)
    .sort((a, b) => a.t - b.t);
}
