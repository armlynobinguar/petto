import { describe, expect, it } from 'vitest';
import { battle, leadLine, matchup, mirrorPcts } from './battle';
import { makePet, type TokenMarket } from './engine';

const tok = (symbol: string, over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: `Addr${symbol}`.padEnd(44, '1'),
  name: symbol,
  symbol,
  priceUsd: 1,
  change1h: 0,
  change24h: 0,
  volume24h: 1_000_000,
  liquidityUsd: 500_000,
  marketCapUsd: 10_000_000,
  buys24h: 50,
  sells24h: 50,
  poolCreatedAt: new Date(Date.now() - 90 * 864e5).toISOString(),
  ...over,
});

describe('mirrorPcts', () => {
  it('fills the bigger side and scales the other to it', () => {
    expect(mirrorPcts(4.2, 2.3)).toEqual([92, 50]);
    expect(mirrorPcts(8.4e6, 11e6)).toEqual([70, 92]);
  });

  it('compares magnitudes, so a fall still gets a bar', () => {
    expect(mirrorPcts(-10, 5)).toEqual([92, 46]);
  });

  it('gives a tiny but non-zero figure a visible bar', () => {
    expect(mirrorPcts(0.01, 100)).toEqual([4, 92]);
  });

  it('is empty when both are zero or not numbers', () => {
    expect(mirrorPcts(0, 0)).toEqual([0, 0]);
    expect(mirrorPcts(Number.NaN, 0)).toEqual([0, 0]);
  });
});

describe('matchup', () => {
  const a = makePet(tok('AAA', { change24h: 4.2, volume24h: 8_400_000, buys24h: 51, sells24h: 49 }));
  const b = makePet(tok('BBB', { change24h: -2.3, volume24h: 11_000_000, buys24h: 48, sells24h: 52 }));
  const rows = matchup(a, b);

  it('has one row per battle round, with the same winners and figures', () => {
    const rounds = battle(a, b).rounds;
    expect(rows.map((r) => r.name)).toEqual(['Price 24h', 'Volume', 'Buys']);
    expect(rows.map((r) => r.winner)).toEqual(rounds.map((r) => r.winner));
    expect(rows.map((r) => [r.a, r.b])).toEqual(rounds.map((r) => [r.a, r.b]));
  });

  it('marks falls so they can be drawn in red', () => {
    expect(rows[0]).toMatchObject({ aDown: false, bDown: true });
  });

  it('keeps every bar between 0 and 100', () => {
    const bars = rows.flatMap((r) => [r.aPct, r.bPct]);
    expect(Math.min(...bars)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...bars)).toBeLessThanOrEqual(100);
  });

  it('draws buy pressure on its own 0 to 100 scale', () => {
    expect(rows[2].aPct).toBe(Math.round(a.stats.energy));
    expect(rows[2].bPct).toBe(Math.round(b.stats.energy));
  });

  it('says who leads', () => {
    expect(rows.map((r) => r.winner)).toEqual(['a', 'b', 'a']);
    expect(leadLine(a, b, rows)).toBe(`${a.name} leads 2 of 3`);
    expect(leadLine(b, a, matchup(b, a))).toBe(`${a.name} leads 2 of 3`);
    expect(leadLine(a, a, matchup(a, a))).toBe('Dead even');
  });
});
