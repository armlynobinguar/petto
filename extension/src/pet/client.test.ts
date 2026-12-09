import { describe, expect, it } from 'vitest';
import { buildMetadata } from '../../../src/nft/metadata';
import { makePet } from '../../../src/pet/engine';
import trendingFixture from '../../../src/lib/__fixtures__/trending_pools.json';
import { baseMintOf, PetClient, trendingTokens, TTL } from './client';

const ORIGIN = 'https://playpetto.xyz';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const POOL = '58oQChx4yWmvKdwLLZzBi4ChoCc2fqCUWBkwMihLYQo2';

const petJson = (mint: string) =>
  buildMetadata(
    makePet({
      address: mint,
      symbol: 'BONK',
      name: 'Bonk',
      priceUsd: 1,
      change1h: 0,
      change24h: 3,
      volume24h: 5e5,
      liquidityUsd: 2e6,
      marketCapUsd: 1e8,
      buys24h: 300,
      sells24h: 200,
    }),
    ORIGIN,
  );

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) => new Response(JSON.stringify(body), { status, headers });

/** A fake server and clock. `answer` decides each response; `calls` records the URLs asked for. */
function setup(answer: (url: string) => Response | Promise<Response>, opts: { maxConcurrent?: number; timeoutMs?: number } = {}) {
  let t = 1_000_000;
  const calls: string[] = [];
  const client = new PetClient({
    origin: `${ORIGIN}/`,
    now: () => t,
    fetch: (async (input: string | URL | Request) => {
      calls.push(String(input));
      return answer(String(input));
    }) as typeof fetch,
    ...opts,
  });
  return { client, calls, tick: (ms: number) => (t += ms) };
}

describe('PetClient.pet', () => {
  it('loads a pet and caches it for a minute', async () => {
    const { client, calls, tick } = setup(() => json(petJson(BONK)));
    const first = await client.pet(BONK);
    expect(first).toMatchObject({ status: 'ok', pet: { mint: BONK, symbol: 'BONK' } });
    expect(calls).toEqual([`${ORIGIN}/api/pet/${BONK}`]);
    await client.pet(BONK);
    expect(calls).toHaveLength(1);
    tick(TTL.ok + 1);
    await client.pet(BONK);
    expect(calls).toHaveLength(2);
  });

  it('asks once when many badges want the same pet at once', async () => {
    const { client, calls } = setup(() => json(petJson(BONK)));
    const all = await Promise.all([client.pet(BONK), client.pet(BONK), client.pet(BONK)]);
    expect(all.every((r) => r.status === 'ok')).toBe(true);
    expect(calls).toHaveLength(1);
  });

  it('remembers addresses that are not pets for a long time', async () => {
    const { client, calls, tick } = setup(() => json({ error: 'No market data for this token on CoinGecko' }, 404));
    expect(await client.pet(BONK)).toEqual({ status: 'none' });
    tick(TTL.ok * 5);
    expect(await client.pet(BONK)).toEqual({ status: 'none' });
    expect(calls).toHaveLength(1);
  });

  it('never calls the API for something that is not an address', async () => {
    const { client, calls } = setup(() => json(petJson(BONK)));
    expect(await client.pet('not-a-mint')).toEqual({ status: 'none' });
    expect(calls).toEqual([]);
  });

  it('treats an answer that is not a pet as no pet', async () => {
    const { client } = setup(() => json({ hello: 'world' }));
    expect(await client.pet(BONK)).toEqual({ status: 'none' });
  });

  it('pauses every request after a rate limit, for as long as retry-after says', async () => {
    let limited = true;
    const { client, calls, tick } = setup((url) =>
      limited ? json({ error: 'Rate limited' }, 503, { 'retry-after': '20' }) : json(petJson(url.split('/').pop()!)),
    );
    expect(await client.pet(BONK)).toEqual({ status: 'busy', retryAt: 1_000_000 + 20_000 });
    // A different pet doesn't even try while paused.
    expect(await client.pet(WIF)).toMatchObject({ status: 'busy' });
    expect(calls).toHaveLength(1);
    limited = false;
    tick(20_001);
    expect(await client.pet(WIF)).toMatchObject({ status: 'ok' });
  });

  it('caps a huge retry-after and defaults a missing one on 429', async () => {
    const { client } = setup(() => json({}, 429));
    expect(await client.pet(BONK)).toEqual({ status: 'busy', retryAt: 1_000_000 + 30_000 });
    const big = setup(() => json({}, 503, { 'retry-after': '99999' }));
    expect(await big.client.pet(BONK)).toEqual({ status: 'busy', retryAt: 1_000_000 + 300_000 });
  });

  it('keeps showing the last pet, marked stale, when the API fails', async () => {
    let down = false;
    const { client, tick } = setup(() => (down ? json({ error: 'CoinGecko is unreachable' }, 502) : json(petJson(BONK))));
    await client.pet(BONK);
    down = true;
    tick(TTL.ok + 1);
    expect(await client.pet(BONK)).toMatchObject({ status: 'ok', stale: true, pet: { mint: BONK } });
    tick(TTL.stale);
    expect(await client.pet(BONK)).toEqual({ status: 'error', message: 'Petto answered 502' });
  });

  it('gives up on a slow answer', async () => {
    const slow = new PetClient({
      origin: ORIGIN,
      timeoutMs: 5,
      fetch: ((_: string, init?: RequestInit) =>
        new Promise((_r, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('The operation was aborted'))))) as typeof fetch,
    });
    expect(await slow.pet(BONK)).toEqual({ status: 'error', message: 'Petto is slow to answer' });
  });

  it('reports a network failure', async () => {
    const { client } = setup(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(await client.pet(BONK)).toEqual({ status: 'error', message: 'Failed to fetch' });
  });

  it('runs at most a few requests at once', async () => {
    let open = 0;
    let most = 0;
    const { client } = setup(
      async (url) => {
        open++;
        most = Math.max(most, open);
        await new Promise((r) => setTimeout(r, 5));
        open--;
        return json(petJson(url.split('/').pop()!));
      },
      { maxConcurrent: 2 },
    );
    const mints = [BONK, WIF, POOL, 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr'];
    const out = await Promise.all(mints.map((m) => client.pet(m)));
    expect(out.every((r) => r.status === 'ok')).toBe(true);
    expect(most).toBe(2);
  });
});

describe('PetClient.poolMint', () => {
  it("finds a pool's base token through the CoinGecko proxy and caches it", async () => {
    const { client, calls } = setup(() =>
      json({ data: { id: `solana_${POOL}`, relationships: { base_token: { data: { id: `solana_${BONK}`, type: 'token' } } } } }),
    );
    expect(await client.poolMint(POOL)).toBe(BONK);
    expect(await client.poolMint(POOL)).toBe(BONK);
    expect(calls).toEqual([`${ORIGIN}/api/cg/onchain/networks/solana/pools/${POOL}`]);
  });

  it('answers null for unknown pools and remembers it', async () => {
    const { client, calls } = setup(() => json({ errors: [{ status: '404' }] }, 404));
    expect(await client.poolMint(POOL)).toBeNull();
    expect(await client.poolMint(POOL)).toBeNull();
    expect(calls).toHaveLength(1);
    expect(await client.poolMint('nope')).toBeNull();
  });
});

describe('PetClient.trending', () => {
  it('reads trending tokens with the same query as the app, and caches them', async () => {
    const { client, calls } = setup(() => json(trendingFixture));
    const list = await client.trending();
    expect(list).toContainEqual({ symbol: 'WARREN', mint: 'F48FcVZSX7yj17mN8ig4GQKY6gM4QK3gzRgxTrTegam4' });
    await client.trending();
    expect(calls).toEqual([`${ORIGIN}/api/cg/onchain/networks/solana/trending_pools?include=base_token%2Cquote_token`]);
  });

  it('is empty when unavailable', async () => {
    const { client } = setup(() => json({}, 500));
    expect(await client.trending()).toEqual([]);
  });
});

describe('parsers', () => {
  it('baseMintOf refuses malformed pool answers', () => {
    expect(baseMintOf(null)).toBeNull();
    expect(baseMintOf({ data: { relationships: { base_token: { data: { id: 'solana_nope' } } } } })).toBeNull();
  });

  it('trendingTokens skips non-tokens and bad entries', () => {
    expect(trendingTokens({ included: [{ type: 'dex', attributes: {} }, { type: 'token', attributes: { address: 'x', symbol: 'X' } }, null] })).toEqual([]);
    expect(trendingTokens({ included: [{ type: 'token', attributes: { address: BONK, symbol: '$bonk' } }] })).toEqual([{ symbol: 'BONK', mint: BONK }]);
    expect(trendingTokens('nope')).toEqual([]);
  });
});
