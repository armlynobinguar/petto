import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from './engine';
import { distanceLabel, fmtLine, LINES, moodPlan } from './preview';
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

describe('mood plan wording', () => {
  const plan = (t: TokenMarket) => Object.fromEntries(moodPlan(makePet(t)).map((o) => [o.mood, o]));

  it('says where each number is today', () => {
    const p = plan(tok());
    expect(p.thriving.needs.map((n) => n.text)).toEqual(['price up more than +13.3% on the day (now +5.0%)']);
    expect(p.ghost.needs.map((n) => n.text)).toEqual(['liquidity under $500 (now $300K)']);
  });

  it('gives sick its other ways in', () => {
    const p = plan(tok());
    expect(p.sick.needs.map((n) => n.field)).toEqual(['price']);
    expect(p.sick.orElse).toHaveLength(2);
    expect(p.sick.orElse[0]).toContain('fewer than 30% of trades');
  });

  it('brings a ghost back with liquidity first', () => {
    const p = plan(tok({ liquidityUsd: 120 }));
    expect(p.happy.needs[0].field).toBe('liquidity');
    expect(p.critical.needs[0].text).toMatch(/^liquidity between \$500 and \$2\.8K/);
  });

  it('writes lines precisely enough to be true', () => {
    expect(fmtLine(LINES.ghostLiquidity)).toBe('$500');
    expect(fmtLine(LINES.criticalLiquidity)).toBe('$2.8K');
    expect(fmtLine(LINES.sickLiquidity)).toBe('$11.2K');
    expect(fmtLine(LINES.thriveLiquidity)).toBe('$63.1K');
    expect(fmtLine(LINES.hungryVolume)).toBe('$1.8K');
    expect(fmtLine(250_000)).toBe('$250K');
  });

  it('counts the changes', () => {
    expect(distanceLabel({ current: true, needs: [] })).toBe('Right now');
    const p = plan(tok({ liquidityUsd: 120 }));
    expect(distanceLabel(p.critical)).toBe('One change away');
    expect(distanceLabel(p.thriving)).toBe('Two changes away');
  });
});
