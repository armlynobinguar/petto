import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../cg';
import { cacheControl, edgeTtl, fetchCoinGecko, isAllowedPath } from '../_lib/coingecko';

describe('isAllowedPath', () => {
  it.each([
    'onchain/networks/solana/tokens/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    'onchain/networks/solana/tokens/multi/a,b',
    'onchain/networks/solana/trending_pools',
    'simple/price',
  ])('allows %s', (path) => expect(isAllowedPath(path)).toBe(true));

  it.each(['', 'key', 'simple/price/extra', 'onchain/networks/eth/tokens/x', 'coins/list', '../onchain/networks/solana/x', 'ONCHAIN/networks/solana/x'])(
    'blocks %s',
    (path) => expect(isAllowedPath(path)).toBe(false),
  );
});

describe('edgeTtl', () => {
  it('mirrors the client cache lifetimes', () => {
    expect(edgeTtl('onchain/networks/solana/pools/p/ohlcv/hour')).toBe(300);
    expect(edgeTtl('onchain/networks/solana/tokens/t/holders_chart')).toBe(3600);
    expect(edgeTtl('onchain/networks/solana/tokens/t/info')).toBe(600);
    expect(edgeTtl('onchain/networks/solana/trending_pools')).toBe(60);
    expect(edgeTtl('simple/price')).toBe(60);
    expect(edgeTtl('onchain/networks/solana/tokens/t')).toBe(30);
  });
});

describe('cacheControl', () => {
  it('shares successes and never stores errors', () => {
    expect(cacheControl(true, 30)).toBe('public, s-maxage=30, stale-while-revalidate=60');
    expect(cacheControl(false, 30)).toBe('no-store');
  });
});

describe('/api/cg proxy', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('COINGECKO_API_KEY', 'test-key');
    vi.stubEnv('COINGECKO_PLAN', 'pro');
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    fetchMock.mockReset();
  });

  const call = (path: string, init?: RequestInit) => handler(new Request(`https://petto.test/api/cg?path=${encodeURIComponent(path)}`, init));

  it('rejects anything but GET', async () => {
    expect((await call('simple/price', { method: 'POST' })).status).toBe(405);
  });

  it('404s paths outside the allow-list without calling CoinGecko', async () => {
    expect((await call('key')).status).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('adds the key server-side and caches successes at the edge', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
    const res = await call('simple/price');
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('s-maxage=60');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://pro-api.coingecko.com/api/v3/simple/price');
    expect((init as RequestInit).headers).toMatchObject({ 'x-cg-pro-api-key': 'test-key' });
  });

  it('never caches upstream errors and passes Retry-After on', async () => {
    fetchMock.mockResolvedValue(new Response('slow down', { status: 429, headers: { 'retry-after': '10' } }));
    const res = await call('onchain/networks/solana/trending_pools');
    expect(res.status).toBe(429);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('retry-after')).toBe('10');
  });

  it('fails closed without a key', async () => {
    vi.stubEnv('COINGECKO_API_KEY', '');
    const res = await call('simple/price');
    expect(res.status).toBe(500);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('refuses to fetch disallowed paths even when called directly', async () => {
    await expect(fetchCoinGecko('coins/list')).rejects.toThrow(/not allowed/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
