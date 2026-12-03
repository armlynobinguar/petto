import type { TokenMarket } from '../pet/engine';
import { cached, ttlFor } from './cache';

/**
 * CoinGecko onchain (Solana) client.
 *
 * All requests go to `/api/cg/*`, which is proxied server-side (Vite dev proxy
 * locally, a serverless function in production) so the API key never ships to
 * the browser.
 */
const BASE = '/api/cg';
const NETWORK = 'solana';

export class CoinGeckoError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const qs = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();
  const url = `${BASE}${path}${qs ? `?${qs}` : ''}`;
  return cached(url, ttlFor(path), async () => {
    const res = await fetch(url, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new CoinGeckoError(res.status, `CoinGecko ${res.status} on ${path}`);
    return res.json() as Promise<T>;
  });
}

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
  'Es9vMFrzaCERmJfrF4H2FYD4KLNaKXYsT1Lk4mRBTsq', // USDT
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

/** One token with its top pool. */
export async function getToken(address: string): Promise<TokenMarket> {
  return parseToken(await get<Envelope<Resource<TokenAttrs>>>(`/onchain/networks/${NETWORK}/tokens/${address}`, { include: 'top_pools' }));
}

/** Up to 30 tokens per call. */
export async function getTokens(addresses: string[]): Promise<TokenMarket[]> {
  const out: TokenMarket[] = [];
  for (let i = 0; i < addresses.length; i += 30) {
    const chunk = addresses.slice(i, i + 30);
    const res = await get<Envelope<Resource<TokenAttrs>[]>>(`/onchain/networks/${NETWORK}/tokens/multi/${chunk.join(',')}`, {
      include: 'top_pools',
    });
    out.push(...parseTokens(res));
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

/** Holder count and concentration, when the plan exposes them. */
export async function getHolders(address: string): Promise<HolderInfo> {
  try {
    return parseHolders(await get<TokenInfoResponse>(`/onchain/networks/${NETWORK}/tokens/${address}/info`));
  } catch {
    return {};
  }
}

async function poolList(kind: 'trending_pools' | 'new_pools'): Promise<TokenMarket[]> {
  return parsePools(await get<Envelope<Resource<PoolAttrs>[]>>(`/onchain/networks/${NETWORK}/${kind}`, { include: 'base_token,quote_token' }));
}

export const getTrendingPools = () => poolList('trending_pools');
export const getNewPools = () => poolList('new_pools');

/** Hourly candles for the last `hours` hours: [timestamp, open, high, low, close, volume]. */
export async function getOhlcv(poolAddress: string, hours = 24): Promise<number[][]> {
  const res = await get<{ data: { attributes: { ohlcv_list: number[][] } } }>(
    `/onchain/networks/${NETWORK}/pools/${poolAddress}/ohlcv/hour`,
    { limit: hours },
  );
  return res.data.attributes.ohlcv_list.slice().reverse();
}

/** SOL's 24h change, used for the habitat weather. */
export async function getSolChange24h(): Promise<number> {
  const res = await get<{ solana?: { usd_24h_change?: number } }>('/simple/price', {
    ids: 'solana',
    vs_currencies: 'usd',
    include_24hr_change: 'true',
  });
  return res.solana?.usd_24h_change ?? 0;
}
