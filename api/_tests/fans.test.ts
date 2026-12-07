import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../fans';
import { DEFAULT_TIP_JAR } from '../../src/actions/jar';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const FAN = '9GrCrNLyFHMYXWjhHHh637Hf5EsZ2wxiZuRddFpyG6Js';

const getSignaturesForAddress = vi.fn();
const getParsedTransactions = vi.fn();
vi.mock('../_lib/actions', async (original) => ({
  ...(await original<typeof import('../_lib/actions')>()),
  devnet: () => ({ getSignaturesForAddress, getParsedTransactions }),
}));
afterEach(() => {
  getSignaturesForAddress.mockReset();
  getParsedTransactions.mockReset();
});

const tx = (kind: string, mint: string, lamports: number) => ({
  blockTime: Math.floor(Date.now() / 1000) - 60,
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

const get = (mint: string) => GET(new Request(`https://playpetto.xyz/api/fans?mint=${mint}`));

describe('GET /api/pet/{mint}/fans', () => {
  it('reads the jar, checks only this pet and answers its wall', async () => {
    getSignaturesForAddress.mockResolvedValue([
      { signature: 's1', err: null, memo: `[56] petto:1:tip:${BONK}` },
      { signature: 's2', err: null, memo: `[55] petto:1:tip:${WIF}` },
      { signature: 's3', err: { InstructionError: [] }, memo: `[58] petto:1:cheer:${BONK}` },
      { signature: 's4', err: null, memo: `[58] petto:1:cheer:${BONK}` },
      { signature: 's5', err: null, memo: null },
    ]);
    getParsedTransactions.mockResolvedValue([tx('tip', BONK, 50_000_000), tx('cheer', BONK, 0)]);

    const res = await get(BONK);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=15, stale-while-revalidate=30');
    expect(getSignaturesForAddress.mock.calls[0][0].toBase58()).toBe(DEFAULT_TIP_JAR);
    expect(getParsedTransactions.mock.calls[0][0]).toEqual(['s1', 's4']);
    const wall = await res.json();
    expect(wall).toMatchObject({ mint: BONK, jar: DEFAULT_TIP_JAR, tips: 1, cheers: 1, tippedLamports: 50_000_000, fans: 1, today: 2 });
    expect(wall.latest.map((e: { signature: string }) => e.signature).sort()).toEqual(['s1', 's4']);
  });

  it('answers an empty wall without asking for transactions', async () => {
    getSignaturesForAddress.mockResolvedValue([]);
    const wall = await (await get(BONK)).json();
    expect(wall).toMatchObject({ cheers: 0, tips: 0, fans: 0, latest: [] });
    expect(getParsedTransactions).not.toHaveBeenCalled();
  });

  it('refuses a bad mint and says when devnet is down, uncached', async () => {
    expect((await get('nope')).status).toBe(400);
    getSignaturesForAddress.mockRejectedValue(new Error('429'));
    const res = await get(BONK);
    expect(res.status).toBe(503);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });
});
