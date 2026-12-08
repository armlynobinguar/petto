import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../season';
import { buildBoard, pickRoster } from '../_lib/season';
import { DEFAULT_TIP_JAR } from '../../src/actions/jar';
import type { TokenMarket } from '../../src/pet/engine';
import { seasonNumbered } from '../../src/season/calendar';
import trending from '../../src/lib/__fixtures__/trending_pools.json';
import token from '../../src/lib/__fixtures__/token.json';

const S1 = seasonNumbered(1);
const DAY = 86_400;
const FAN = '9GrCrNLyFHMYXWjhHHh637Hf5EsZ2wxiZuRddFpyG6Js';
const CHEERED = token.data.attributes.address;

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

/** Daily candles newest first, as CoinGecko sends them: a steady climb through the season. */
const candles = (days: number, from = 1) => ({
  data: {
    attributes: {
      ohlcv_list: Array.from({ length: days }, (_, i) => {
        const close = from * (1 + 0.05 * i);
        return [S1.start + i * DAY, close, close, close, close, 50_000];
      }).reverse(),
    },
  },
});

const fetchMock = vi.fn();
const getSignaturesForAddress = vi.fn();
const getParsedTransactions = vi.fn();
vi.mock('../_lib/actions', async (original) => ({
  ...(await original<typeof import('../_lib/actions')>()),
  devnet: () => ({ getSignaturesForAddress, getParsedTransactions }),
}));

const tx = (kind: string, mint: string, lamports: number, blockTime: number) => ({
  blockTime,
  meta: { err: null },
  transaction: {
    message: {
      instructions: [
        { program: 'system', parsed: { type: 'transfer', info: { source: FAN, destination: DEFAULT_TIP_JAR, lamports } } },
        { program: 'spl-memo', parsed: `petto:1:${kind}:${mint}` },
      ],
    },
  },
});

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('COINGECKO_API_KEY', 'test-key');
  vi.stubEnv('COINGECKO_PLAN', 'pro');
  fetchMock.mockImplementation(async (url: string) => {
    if (url.includes('/trending_pools')) return json(trending);
    if (url.includes('/tokens/multi/')) return json({ data: [token.data], included: token.included });
    if (url.includes('/ohlcv/day')) return json(candles(8));
    return json({}, 404);
  });
  const t = S1.start + 2 * DAY;
  getSignaturesForAddress.mockResolvedValue([
    { signature: 'a', err: null, memo: `[56] petto:1:cheer:${CHEERED}`, blockTime: t },
    { signature: 'b', err: null, memo: `[56] petto:1:tip:${CHEERED}`, blockTime: t },
    { signature: 'old', err: null, memo: `[56] petto:1:cheer:${CHEERED}`, blockTime: S1.start - DAY },
    { signature: 'junk', err: null, memo: null, blockTime: t },
  ]);
  getParsedTransactions.mockImplementation(async (sigs: string[]) => sigs.map((s) => tx(s === 'b' ? 'tip' : 'cheer', CHEERED, s === 'b' ? 20_000_000 : 0, t)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  fetchMock.mockReset();
  getSignaturesForAddress.mockReset();
  getParsedTransactions.mockReset();
});

describe('the season board', () => {
  it('scores trending pets and the pets fans cheered this season', async () => {
    const board = await buildBoard(S1, Date.parse('2026-12-08T12:00:00Z'));
    expect(board.season.number).toBe(1);
    expect(board.pets.length).toBeGreaterThan(1);
    expect(board.pets.length).toBeLessThanOrEqual(20);
    // Only this season's Petto transactions are read back.
    expect(getParsedTransactions.mock.calls[0][0]).toEqual(['a', 'b']);

    const cheered = board.pets.find((p) => p.mint === CHEERED)!;
    expect(cheered.parts.find((p) => p.id === 'fans')).toMatchObject({ points: 35, detail: '1 cheer, 1 tip' });
    // Eight happy-or-better days climbing 5% a day; the cheered pet's fans put it on top.
    expect(cheered.rank).toBe(1);
    expect(board.pets.map((p) => p.rank)).toEqual([...board.pets.map((p) => p.rank)].sort((a, b) => a - b));

    expect(board.trainers).toEqual([
      expect.objectContaining({ rank: 1, wallet: FAN, points: 35, cheers: 1, tips: 1, tippedLamports: 20_000_000, topPet: CHEERED }),
    ]);
  });

  it('still ranks pets when devnet is down, without trainers', async () => {
    getSignaturesForAddress.mockRejectedValue(new Error('429'));
    const board = await buildBoard(S1);
    expect(board.trainers).toBeNull();
    expect(board.pets.length).toBeGreaterThan(0);
    expect(board.pets.every((p) => p.parts.find((x) => x.id === 'fans')!.points === 0)).toBe(true);
  });

  it('scores a pet whose candles fail as zero rather than dropping the board', async () => {
    fetchMock.mockImplementation(async (url: string) => (url.includes('/trending_pools') ? json(trending) : json({}, 429)));
    getSignaturesForAddress.mockResolvedValue([]);
    const board = await buildBoard(S1);
    expect(board.pets.length).toBeGreaterThan(0);
    expect(board.pets[0].points).toBe(0);
  });
});

describe('the roster', () => {
  const tok = (address: string, pool = `pool-${address}`): TokenMarket =>
    ({ address, symbol: address, name: address, poolAddress: pool || undefined }) as TokenMarket;

  it('puts fans’ pets first, skips duplicates and pets without a pool, and stops at the size', () => {
    const out = pickRoster([tok('a'), tok('b'), tok('c', ''), tok('d')], [tok('b'), tok('z')], 3);
    expect(out.map((t) => t.address)).toEqual(['b', 'z', 'a']);
  });
});

describe('GET /api/season', () => {
  it('answers the board, shared at the edge for ten minutes', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=600, stale-while-revalidate=1200');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const body = await res.json();
    expect(body.season.label).toMatch(/^SEASON \d+$/);
  });

  it('says so when the key is missing, and never caches it', async () => {
    vi.stubEnv('COINGECKO_API_KEY', '');
    const res = await GET();
    expect(res.status).toBe(500);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('answers 503 when CoinGecko fails', async () => {
    fetchMock.mockResolvedValue(json({}, 429));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: expect.stringMatching(/busy/) });
  });
});
