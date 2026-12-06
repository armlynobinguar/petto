import { describe, expect, it } from 'vitest';
import { fmtPct, fmtPrice, fmtUsd, makePet, moodFor, stageFor, statsFor, weatherFor, type TokenMarket } from './engine';

const base: TokenMarket = {
  address: 'Test111111111111111111111111111111111111111',
  symbol: 'TEST',
  name: 'Test Token',
  priceUsd: 0.01,
  change1h: 0,
  change24h: 0,
  volume24h: 100_000,
  liquidityUsd: 200_000,
  marketCapUsd: 500_000,
  buys24h: 500,
  sells24h: 500,
  poolCreatedAt: new Date(Date.now() - 10 * 24 * 36e5).toISOString(),
};
const tok = (over: Partial<TokenMarket>): TokenMarket => ({ ...base, ...over });

describe('statsFor', () => {
  it('keeps every stat within 0–100', () => {
    const s = statsFor(tok({ liquidityUsd: 1e12, volume24h: 1e12, change24h: 900, buys24h: 10, sells24h: 0 }));
    for (const v of Object.values(s)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(100);
    }
  });

  it('maps liquidity on a log scale ($1K → 0, $1M → 100)', () => {
    expect(statsFor(tok({ liquidityUsd: 1_000 })).health).toBe(0);
    expect(statsFor(tok({ liquidityUsd: 1_000_000 })).health).toBe(100);
    expect(statsFor(tok({ liquidityUsd: 31_623 })).health).toBeCloseTo(50, 0);
  });

  it('derives energy from the buy share of trades', () => {
    expect(statsFor(tok({ buys24h: 75, sells24h: 25 })).energy).toBe(75);
    expect(statsFor(tok({ buys24h: 0, sells24h: 0 })).energy).toBe(0);
  });
});

describe('moodFor', () => {
  const mood = (t: TokenMarket) => moodFor(t, statsFor(t));

  it('is a ghost once the pool is basically empty', () => {
    expect(mood(tok({ liquidityUsd: 100 }))).toBe('ghost');
  });

  it('is critical with very thin liquidity', () => {
    expect(mood(tok({ liquidityUsd: 2_000 }))).toBe('critical');
  });

  it('is sick when sellers dominate', () => {
    expect(mood(tok({ buys24h: 100, sells24h: 900 }))).toBe('sick');
  });

  it('is sick after a crash', () => {
    expect(mood(tok({ change24h: -45 }))).toBe('sick');
  });

  it('is hungry when nobody trades', () => {
    expect(mood(tok({ volume24h: 500 }))).toBe('hungry');
  });

  it('is thriving with strong price, buyers and liquidity', () => {
    expect(mood(tok({ change24h: 30, buys24h: 800, sells24h: 200, liquidityUsd: 600_000 }))).toBe('thriving');
  });

  it('is happy otherwise', () => {
    expect(mood(base)).toBe('happy');
  });
});

describe('stageFor', () => {
  it.each([
    [100_000, 'Baby'],
    [250_000, 'Teen'],
    [1_000_000, 'Adult'],
    [10_000_000, 'Legend'],
  ])('market cap %d → %s', (mcap, stage) => {
    expect(stageFor(tok({ marketCapUsd: mcap }))).toBe(stage);
  });
});

describe('makePet', () => {
  it('is deterministic for the same token', () => {
    expect(makePet(base)).toEqual(makePet(base));
  });

  it('uses the given name', () => {
    expect(makePet(base, 'Lily').name).toBe('Lily');
  });

  it('earns Whale Magnet when the top 10 hold 30%+ and wears shades', () => {
    const pet = makePet(tok({ top10HolderPct: 40.5 }));
    expect(pet.traits).toContain('Whale Magnet');
    expect(pet.accessory).toBe('shades');
    expect(makePet(tok({ top10HolderPct: 12 })).traits).not.toContain('Whale Magnet');
  });

  it('gives Legends a crown', () => {
    expect(makePet(tok({ marketCapUsd: 50_000_000 })).accessory).toBe('crown');
  });
});

describe('weatherFor', () => {
  it('follows SOL’s 24h move', () => {
    expect(weatherFor(3)).toBe('sunny');
    expect(weatherFor(-4)).toBe('rain');
    expect(weatherFor(-12)).toBe('storm');
  });
});

describe('formatters', () => {
  it('formats USD compactly', () => {
    expect(fmtUsd(1_200_000)).toBe('$1.2M');
    expect(fmtUsd(482_000)).toBe('$482K');
    expect(fmtUsd(2.5)).toBe('$2.50');
  });

  it('formats signed percentages', () => {
    expect(fmtPct(12.44)).toBe('+12.4%');
    expect(fmtPct(-3)).toBe('−3.0%');
  });
});

describe('fmtPrice', () => {
  it('keeps three significant digits for small prices', () => {
    expect(fmtPrice(0.0000017775)).toBe('$0.00000178');
    expect(fmtPrice(0.0799)).toBe('$0.0799');
    expect(fmtPrice(0.00012345)).toBe('$0.000123');
    expect(fmtPrice(2.5e-9)).toBe('$0.0000000025');
  });

  it('shows cents from ten cents up, like fmtUsd above a dollar', () => {
    expect(fmtPrice(0.5)).toBe('$0.50');
    expect(fmtPrice(1.1)).toBe('$1.10');
    expect(fmtPrice(0)).toBe('$0');
  });
});
