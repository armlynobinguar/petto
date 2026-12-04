import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import metadataHandler from '../pet';
import imageHandler from '../pet-image';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  vi.stubEnv('COINGECKO_PLAN', 'pro');
  fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json(info) : json(token)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
});

const meta = (mint: string, init?: RequestInit) => metadataHandler(new Request(`https://preview.playpetto.xyz/api/pet?mint=${encodeURIComponent(mint)}`, init));
const image = (mint: string) => imageHandler(new Request(`https://playpetto.xyz/api/pet-image?mint=${encodeURIComponent(mint)}`));

describe('/api/pet/{mint}', () => {
  it('answers live Metaplex JSON, cached like the token data', async () => {
    const res = await meta(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=30, stale-while-revalidate=60');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const body = await res.json();
    expect(body.symbol).toBe('PETTO');
    expect(body.attributes.find((a: { trait_type: string }) => a.trait_type === 'Species').value).toBe('Puppo');
  });

  it('builds absolute URLs from the request host', async () => {
    const body = await (await meta(BONK)).json();
    expect(body.image).toBe(`https://preview.playpetto.xyz/api/pet/${BONK}/image.svg`);
    expect(body.external_url).toBe(`https://preview.playpetto.xyz/pet/${BONK}`);
  });

  it('only calls the allow-listed token endpoints', async () => {
    await meta(BONK);
    const urls = fetchMock.mock.calls.map(([u]) => u as string);
    expect(urls).toEqual([
      `https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${BONK}?include=top_pools`,
      `https://pro-api.coingecko.com/api/v3/onchain/networks/solana/tokens/${BONK}/info`,
    ]);
  });

  it.each(['', 'not-a-mint', '../../simple/price', `${BONK}/../../coins`])('rejects %j without calling CoinGecko', async (mint) => {
    const res = await meta(mint);
    expect(res.status).toBe(400);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('404s tokens CoinGecko does not know, without caching', async () => {
    fetchMock.mockImplementation(async () => json({ status: { error_message: 'not found' } }, 404));
    const res = await meta(BONK);
    expect(res.status).toBe(404);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('turns rate limits into a retryable 503, without caching', async () => {
    fetchMock.mockImplementation(async () => json({}, 429, { 'retry-after': '12' }));
    const res = await meta(BONK);
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('12');
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('still answers when holder info fails', async () => {
    fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json({}, 500) : json(token)));
    expect((await meta(BONK)).status).toBe(200);
  });

  it('fails closed without a key', async () => {
    vi.stubEnv('COINGECKO_API_KEY', '');
    const res = await meta(BONK);
    expect(res.status).toBe(500);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers HEAD without a body and refuses other methods', async () => {
    const head = await meta(BONK, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(await head.text()).toBe('');
    expect((await meta(BONK, { method: 'POST' })).status).toBe(405);
  });
});

describe('/api/pet/{mint}/image.svg', () => {
  it('answers the live card as an inert SVG', async () => {
    const res = await image(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(res.headers.get('cache-control')).toContain('s-maxage=30');
    const svg = await res.text();
    expect(svg).toContain('$BONK');
    expect(svg).not.toMatch(/<script|on\w+=/i);
  });

  it('never caches errors', async () => {
    const res = await image('nope');
    expect(res.status).toBe(400);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
