import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, OPTIONS } from '../action';
import token from '../../src/lib/__fixtures__/token.json';
import info from '../../src/lib/__fixtures__/token_info.json';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  fetchMock.mockImplementation(async (url: string) => (url.includes('/info') ? json(info) : json(token)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
});

const get = (mint: string) => GET(new Request(`https://playpetto.xyz/api/action?mint=${encodeURIComponent(mint)}`));

describe('GET /api/actions/pet/{mint}', () => {
  it('answers the pet Blink with Action headers, cached like the token', async () => {
    const res = await get(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-action-version')).toBe('2.4');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=30, stale-while-revalidate=60');
    const body = await res.json();
    expect(body.type).toBe('action');
    expect(body.icon).toBe(`https://playpetto.xyz/api/share/${BONK}/card.png`);
    expect(body.links.actions.length).toBeGreaterThanOrEqual(2);
    for (const a of body.links.actions) expect(a.href.startsWith(`https://playpetto.xyz/api/actions/pet/${BONK}?do=`)).toBe(true);
  });

  it('refuses something that is not a mint', async () => {
    const res = await get('not-a-mint');
    expect(res.status).toBe(400);
    expect((await res.json()).message).toMatch(/mint/);
  });

  it('keeps the card with its buttons off when CoinGecko has no data', async () => {
    fetchMock.mockImplementation(async () => json({ errors: [] }, 404));
    const res = await get(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    const body = await res.json();
    expect(body.disabled).toBe(true);
    expect(body.error.message).toMatch(/No market data/);
  });

  it('says the pet is napping when CoinGecko is rate limited', async () => {
    fetchMock.mockImplementation(async () => json({}, 429));
    const body = await (await get(BONK)).json();
    expect(body.disabled).toBe(true);
    expect(body.error.message).toMatch(/napping/);
  });
});

describe('OPTIONS /api/actions/pet/{mint}', () => {
  it('answers the CORS preflight', () => {
    const res = OPTIONS();
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-methods')).toContain('POST');
  });
});
