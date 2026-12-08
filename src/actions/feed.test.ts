import { describe, expect, it } from 'vitest';
import { buildWall, EMPTY_WALL, eventFromParsed, eventLine, shortAddress, timeAgo, type FanEvent, type ParsedLike } from './feed';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';
const JAR = 'E4dEkD8hzfuNUwn1FshTRhjYp7ZVkAhR8D6Nfz5XwFop';
const FAN = '9GrCrNLyFHMYXWjhHHh637Hf5EsZ2wxiZuRddFpyG6Js';

const parsed = (memo: string, lamports: number, opts: { to?: string; err?: unknown; blockTime?: number } = {}): ParsedLike => ({
  blockTime: opts.blockTime ?? 1_765_000_000,
  meta: { err: opts.err ?? null },
  transaction: {
    message: {
      instructions: [
        { program: 'system', parsed: { type: 'transfer', info: { source: FAN, destination: opts.to ?? JAR, lamports } } },
        { program: 'spl-memo', parsed: memo },
      ],
    },
  },
});

describe('eventFromParsed', () => {
  it('reads a tip with the lamports that really moved', () => {
    expect(eventFromParsed('sig', parsed(`petto:1:tip:${BONK}`, 50_000_000), JAR, BONK)).toEqual({
      signature: 'sig',
      kind: 'tip',
      fan: FAN,
      lamports: 50_000_000,
      at: 1_765_000_000_000,
    });
  });

  it('reads cheers and collects as zero-lamport actions', () => {
    expect(eventFromParsed('a', parsed(`petto:1:cheer:${BONK}`, 0), JAR, BONK)?.kind).toBe('cheer');
    expect(eventFromParsed('b', parsed(`petto:1:collect:${BONK}`, 7), JAR, BONK)).toMatchObject({ kind: 'collect', lamports: 0 });
  });

  it('skips failed transactions, other pets, other memos and transfers that miss the jar', () => {
    expect(eventFromParsed('x', parsed(`petto:1:tip:${BONK}`, 1, { err: { InstructionError: [0, 'Custom'] } }), JAR, BONK)).toBeNull();
    expect(eventFromParsed('x', parsed(`petto:1:tip:${WIF}`, 1), JAR, BONK)).toBeNull();
    expect(eventFromParsed('x', parsed('gm', 1), JAR, BONK)).toBeNull();
    expect(eventFromParsed('x', parsed(`petto:1:tip:${BONK}`, 1, { to: WIF }), JAR, BONK)).toBeNull();
    expect(eventFromParsed('x', null, JAR, BONK)).toBeNull();
  });
});

describe('buildWall', () => {
  const NOW = 1_765_100_000_000;
  const ev = (kind: FanEvent['kind'], fan: string, lamports: number, hoursAgo: number): FanEvent => ({
    signature: `${kind}-${fan}-${hoursAgo}`,
    kind,
    fan,
    lamports,
    at: NOW - hoursAgo * 3600_000,
  });

  it('counts each kind, the SOL tipped, fans and today', () => {
    const wall = buildWall(
      BONK,
      [ev('cheer', 'a', 0, 1), ev('tip', 'a', 10_000_000, 30), ev('tip', 'b', 50_000_000, 2), ev('collect', 'c', 0, 50), ev('cheer', 'b', 0, 3)],
      NOW,
    );
    expect(wall).toMatchObject({ cheers: 2, tips: 2, collects: 1, tippedLamports: 60_000_000, fans: 3, today: 3 });
    expect(wall.topTipper).toEqual({ fan: 'b', lamports: 50_000_000 });
  });

  it('keeps the newest actions first', () => {
    const wall = buildWall(BONK, [ev('cheer', 'a', 0, 5), ev('cheer', 'b', 0, 1), ev('cheer', 'c', 0, 3)], NOW, 2);
    expect(wall.latest.map((e) => e.fan)).toEqual(['b', 'c']);
  });

  it('adds up a fan who tipped more than once', () => {
    const wall = buildWall(BONK, [ev('tip', 'a', 30_000_000, 1), ev('tip', 'a', 30_000_000, 2), ev('tip', 'b', 50_000_000, 3)], NOW);
    expect(wall.topTipper).toEqual({ fan: 'a', lamports: 60_000_000 });
  });

  it('is empty with no actions', () => {
    expect(buildWall(BONK, [], NOW)).toEqual(EMPTY_WALL(BONK));
  });

  it('counts this season’s actions apart, for season points', () => {
    const dec3 = Date.parse('2026-12-03T12:00:00Z');
    const at = (kind: FanEvent['kind'], iso: string): FanEvent => ({ signature: `${kind}-${iso}`, kind, fan: 'a', lamports: 0, at: Date.parse(iso) });
    const wall = buildWall(BONK, [at('cheer', '2026-12-02T00:00:00Z'), at('tip', '2026-12-01T00:00:00Z'), at('cheer', '2026-11-30T23:59:00Z')], dec3);
    expect(wall.cheers).toBe(2);
    expect(wall.season).toEqual({ cheers: 1, tips: 1, collects: 0 });
  });
});

describe('shortAddress', () => {
  it('keeps the ends of an address', () => {
    expect(shortAddress(FAN)).toBe('9GrC…G6Js');
    expect(shortAddress('short')).toBe('short');
  });
});

describe('timeAgo', () => {
  const NOW = 1_765_100_000_000;
  it('rounds down to the biggest unit', () => {
    expect(timeAgo(NOW - 20_000, NOW)).toBe('just now');
    expect(timeAgo(NOW + 5_000, NOW)).toBe('just now');
    expect(timeAgo(NOW - 5 * 60_000, NOW)).toBe('5m ago');
    expect(timeAgo(NOW - 3 * 3600_000 - 1, NOW)).toBe('3h ago');
    expect(timeAgo(NOW - 50 * 3600_000, NOW)).toBe('2d ago');
  });
});

describe('eventLine', () => {
  const base = { signature: 's', fan: FAN, lamports: 0, at: 0 };
  it('says who did what', () => {
    expect(eventLine({ ...base, kind: 'tip', lamports: 50_000_000 })).toBe('9GrC…G6Js tipped 0.05 SOL');
    expect(eventLine({ ...base, kind: 'cheer' })).toBe('9GrC…G6Js cheered');
    expect(eventLine({ ...base, kind: 'collect' })).toBe('9GrC…G6Js collected it as an NFT');
  });
  it('calls a cheer for a ghost a flower', () => {
    expect(eventLine({ ...base, kind: 'cheer' }, true)).toBe('9GrC…G6Js left a flower');
  });
});
