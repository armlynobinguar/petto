import type { TokenMarket } from '../pet/engine';
import { cached, ttlFor } from './cache';
import {
  parseDailyCandles,
  parseHolders,
  parseHoldersChart,
  parsePools,
  parseToken,
  parseTokens,
  type DailyCandle,
  type Envelope,
  type HolderInfo,
  type HolderPoint,
  type HoldersChartResponse,
  type OhlcvResponse,
  type PoolAttrs,
  type Resource,
  type TokenAttrs,
  type TokenInfoResponse,
} from './parse';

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
  constructor(
    public status: number,
    message: string,
  ) {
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

export * from './parse';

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
  const res = await get<{ data: { attributes: { ohlcv_list: number[][] } } }>(`/onchain/networks/${NETWORK}/pools/${poolAddress}/ohlcv/hour`, { limit: hours });
  return res.data.attributes.ohlcv_list.slice().reverse();
}

/** Daily candles for the last `days` days of a pool, oldest first. */
export async function getDailyCandles(poolAddress: string, days = 30): Promise<DailyCandle[]> {
  return parseDailyCandles(await get<OhlcvResponse>(`/onchain/networks/${NETWORK}/pools/${poolAddress}/ohlcv/day`, { limit: days }));
}

/**
 * Holder counts over the last `days` days, oldest first. The holder chart is on paid plans only,
 * so this resolves to an empty list when CoinGecko refuses it: the pet just remembers less.
 */
export async function getHoldersChart(address: string, days: 7 | 30 | 'max' = 30): Promise<HolderPoint[]> {
  try {
    return parseHoldersChart(await get<HoldersChartResponse>(`/onchain/networks/${NETWORK}/tokens/${address}/holders_chart`, { days }));
  } catch {
    return [];
  }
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
