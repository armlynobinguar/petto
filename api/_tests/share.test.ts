import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import handler from '../share';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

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

const share = (mint: string, init?: RequestInit) => handler(new Request(`https://playpetto.xyz/api/share?mint=${encodeURIComponent(mint)}`, init));
const content = (html: string, key: string) => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1];

describe('/s/{mint}', () => {
  it("previews the pet's live card and mood, cached like the token data", async () => {
    const res = await share(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/html; charset=utf-8');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=30, stale-while-revalidate=60');
    const html = await res.text();
    expect(content(html, 'twitter:image')).toBe(`https://playpetto.xyz/api/share/${BONK}/card.png`);
    expect(content(html, 'og:url')).toBe(`https://playpetto.xyz/s/${BONK}`);
    expect(content(html, 'og:title')).toMatch(/ the \$BONK Puppo is [A-Z]+$/);
    expect(content(html, 'og:description')).toContain('Data by CoinGecko API');
  });

  it('redirects people to the pet profile', async () => {
    const html = await (await share(BONK)).text();
    expect(html).toContain(`url=https://playpetto.xyz/pet/${BONK}`);
  });

  it('still works when CoinGecko is down, with the site preview and no caching', async () => {
    fetchMock.mockRejectedValue(new Error('offline'));
    const res = await share(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const html = await res.text();
    expect(content(html, 'og:image')).toBe('https://playpetto.xyz/og.png');
    expect(html).toContain(`url=https://playpetto.xyz/pet/${BONK}`);
  });

  it.each(['', 'nope', '../../simple/price'])('sends %j home with a 404 and never calls CoinGecko', async (mint) => {
    const res = await share(mint);
    expect(res.status).toBe(404);
    expect(await res.text()).toContain('url=https://playpetto.xyz/');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('answers HEAD without a body and refuses other methods', async () => {
    expect((await share(BONK, { method: 'HEAD' })).body).toBeNull();
    expect((await share(BONK, { method: 'POST' })).status).toBe(405);
  });
});
