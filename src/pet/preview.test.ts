import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from './engine';
import { distanceLabel, LINES, moodPlan } from './preview';
import { MOOD_ORDER } from './tone';

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Prev111111111111111111111111111111111111111',
  symbol: 'PREV',
  name: 'Previewer',
  priceUsd: 0.02,
  change1h: 0.4,
  change24h: 5,
  volume24h: 200_000,
  liquidityUsd: 300_000,
  marketCapUsd: 600_000,
  buys24h: 600,
  sells24h: 400,
  holders: 4_200,
  ...over,
});

/** One token in every mood, plus awkward ones: no trades, a crash, exactly on a line. */
const TOKENS: TokenMarket[] = [
  tok(),
  tok({ change24h: 40, buys24h: 800, sells24h: 200 }),
  tok({ volume24h: 600 }),
  tok({ change24h: -45 }),
  tok({ liquidityUsd: 1_500 }),
  tok({ liquidityUsd: 120 }),
  tok({ buys24h: 0, sells24h: 0, volume24h: 0 }),
  tok({ buys24h: 100, sells24h: 900 }),
  tok({ liquidityUsd: 8_000, change24h: -60, volume24h: 50 }),
  tok({ liquidityUsd: LINES.thriveLiquidity, change24h: LINES.thriveRise }),
];

describe('moodPlan', () => {
  it('covers the six moods, best first, with exactly one current', () => {
    const plan = moodPlan(makePet(tok()));
    expect(plan.map((o) => o.mood)).toEqual([...MOOD_ORDER]);
    expect(plan.filter((o) => o.current).map((o) => o.mood)).toEqual(['happy']);
  });

  it('asks nothing for the mood the pet is already in', () => {
    for (const t of TOKENS) {
      const pet = makePet(t);
      const here = moodPlan(pet).find((o) => o.current)!;
      expect(here.mood).toBe(pet.mood);
      expect(here.needs).toEqual([]);
    }
  });

  it('gives a token that really lands in each mood, for every starting point', () => {
    for (const t of TOKENS) {
      for (const o of moodPlan(makePet(t))) {
        expect(makePet(o.token).mood, `${t.symbol} ${makePet(t).mood} → ${o.mood}`).toBe(o.mood);
      }
    }
  });

  it('only lists a change when it moved that number', () => {
    for (const t of TOKENS) {
      for (const o of moodPlan(makePet(t))) {
        const moved = {
          liquidity: o.token.liquidityUsd !== t.liquidityUsd,
          price: o.token.change24h !== t.change24h,
          buys: o.token.buys24h !== t.buys24h || o.token.sells24h !== t.sells24h,
          volume: o.token.volume24h !== t.volume24h,
        };
        for (const n of o.needs) expect(moved[n.field]).toBe(true);
        expect(Object.values(moved).filter(Boolean).length).toBe(o.needs.length);
      }
    }
  });
});
