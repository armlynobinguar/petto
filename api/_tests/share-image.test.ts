import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../share-image';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  vi.stubEnv('COINGECKO_PLAN', 'pro');
  fetchMock.mockImplementation(async (input: string | URL) => {
    const url = String(input);
    if (url.startsWith('https://playpetto.xyz/fonts/')) {
      return new Response(readFileSync(`public${new URL(url).pathname}`));
    }
    return url.includes('/info') ? json(info) : json(token);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
});

const card = (mint: string, init?: RequestInit) => handler(new Request(`https://playpetto.xyz/api/share-image?mint=${encodeURIComponent(mint)}`, init));

describe('/api/share/{mint}/card.png', () => {
  it('draws a PNG, cached like the token data', async () => {
    const res = await card(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=30, stale-while-revalidate=60');
    const bytes = new Uint8Array(await res.arrayBuffer());
    expect([...bytes.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  }, 20_000);

  it('answers HEAD with headers only', async () => {
    const res = await card(BONK, { method: 'HEAD' });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(res.body).toBeNull();
  }, 20_000);

  it.each(['', 'not-a-mint', '../../simple/price'])('sends the site preview for %j without calling CoinGecko', async (mint) => {
    const res = await card(mint);
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://playpetto.xyz/og.png');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-petto-card-error')).toBe('400');
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('coingecko'))).toBe(false);
  });

  it('sends the site preview when the token is unknown', async () => {
    fetchMock.mockImplementation(async (input: string | URL) =>
      String(input).includes('/fonts/') ? new Response(readFileSync(`public${new URL(String(input)).pathname}`)) : json({}, 404),
    );
    const res = await card(BONK);
    expect(res.status).toBe(302);
    expect(res.headers.get('x-petto-card-error')).toBe('404');
  });

  it('refuses other methods', async () => {
    const res = await card(BONK, { method: 'POST' });
    expect(res.status).toBe(405);
    expect(res.headers.get('allow')).toBe('GET, HEAD');
  });
});
