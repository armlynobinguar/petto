/**
 * The mood preview: for each of the six moods, what this token's numbers would have to do for its
 * pet to feel that way. It runs the mood rules (engine.ts moodFor) backwards from today's data,
 * changing as little as it can, and keeps the changed token so tests can run it forwards again.
 */
import { fmtPct, fmtUsd, makePet, type Pet, type TokenMarket } from './engine';
import type { Mood } from './species';
import { MOOD_ORDER } from './tone';

/** Liquidity or volume where a log-scale stat reaches `score` out of 100 (inverse of engine's logScale). */
const logTarget = (score: number, lo: number, hi: number) => 10 ** (lo + (score / 100) * (hi - lo));

/** The lines moodFor draws, as numbers people can read. */
export const LINES = {
  /** Under this much liquidity the pool is gone: a ghost. */
  ghostLiquidity: 500,
  /** Health 15: below it a pet is critical. */
  criticalLiquidity: logTarget(15, 3, 6),
  /** Health 35: below it a pet is sick. */
  sickLiquidity: logTarget(35, 3, 6),
  /** Health 60: above it a pet can thrive. */
  thriveLiquidity: logTarget(60, 3, 6),
  /** Hunger 30: less volume than this and a pet is hungry. */
  hungryVolume: logTarget(30, 2, 6.2),
  /** A day that falls more than this makes a pet sick. */
  sickDrop: -30,
  /** Mood stat 70: a day up more than this can make a pet thrive. */
  thriveRise: 20 / 1.5,
  /** Energy 30: fewer buys than this share of trades makes a pet sick. */
  sickBuys: 30,
  /** Energy 55: more buys than this share of trades can make a pet thrive. */
  thriveBuys: 55,
} as const;

/**
 * A line in dollars, precise enough to be true: $2.8K, not fmtUsd's $3K, since a pet at $2.9K is
 * on the other side of it.
 */
export function fmtLine(n: number): string {
  if (n < 1_000) return `$${Math.round(n)}`;
  if (n < 1_000_000) return `$${(n / 1_000).toFixed(n < 100_000 ? 1 : 0)}K`;
  return fmtUsd(n);
}

export type NeedField = 'liquidity' | 'price' | 'buys' | 'volume';

export interface Need {
  field: NeedField;
  /** "liquidity above $63.1K (now $12.0K)" */
  text: string;
}

export interface MoodOption {
  mood: Mood;
  /** The pet is in this mood right now. */
  current: boolean;
  /** What would have to change, fewest first. Empty for the current mood. */
  needs: Need[];
  /** Other single changes that would do it too (only sick has more than one way in). */
  orElse: string[];
  /** Today's token with the changes applied: makePet on it gives this mood. */
  token: TokenMarket;
}

const buyPct = (t: TokenMarket) => {
  const total = t.buys24h + t.sells24h;
  return total > 0 ? (t.buys24h / total) * 100 : 0;
};

/** A token with the same trade count but `pct`% of them buys; a token with no trades gets 100. */
function withBuys(t: TokenMarket, buys: (total: number) => number): TokenMarket {
  const total = t.buys24h + t.sells24h || 100;
  const b = Math.min(total, Math.max(0, buys(total)));
  return { ...t, buys24h: b, sells24h: total - b };
}

const now = (t: TokenMarket, f: NeedField) =>
  f === 'liquidity' ? fmtUsd(t.liquidityUsd) : f === 'volume' ? fmtUsd(t.volume24h) : f === 'price' ? fmtPct(t.change24h) : `${Math.round(buyPct(t))}%`;

class Plan {
  token: TokenMarket;
  needs: Need[] = [];
  constructor(private readonly from: TokenMarket) {
    this.token = { ...from };
  }
  private need(field: NeedField, text: string) {
    this.needs.push({ field, text: `${text} (now ${now(this.from, field)})` });
  }

  /** Liquidity at or above `lo` and below `hi`. */
  liquidity(lo: number, hi = Infinity) {
    const l = this.token.liquidityUsd;
    if (l >= lo && l < hi) return this;
    const range = hi < Infinity && lo > 0;
    this.token.liquidityUsd = l < lo ? (range ? Math.sqrt(lo * hi) : lo * 1.05) : range ? Math.sqrt(lo * hi) : hi * 0.95;
    if (range) this.need('liquidity', `liquidity between ${fmtLine(lo)} and ${fmtLine(hi)}`);
    else if (l < lo) this.need('liquidity', `liquidity above ${fmtLine(lo)}`);
    else this.need('liquidity', `liquidity under ${fmtLine(hi)}`);
    return this;
  }

  /** A day's change above `min`% (and at or below `max`%). */
  price(min: number, max = Infinity) {
    const c = this.token.change24h;
    if (c > min && c <= max) return this;
    if (c <= min) {
      this.token.change24h = Math.floor(min) + 2;
      this.need('price', min < 0 ? `a day that falls less than ${Math.abs(min)}%` : `price up more than ${fmtPct(min)} on the day`);
    } else {
      this.token.change24h = max < 0 ? max - 1 : Math.max(min + 1, Math.floor(max) - 3);
      this.need('price', max < 0 ? `price down more than ${Math.abs(max)}% on the day` : `price up no more than ${fmtPct(max)} on the day`);
    }
    return this;
  }

  /** More than `min`% of trades being buys (at least `min`% when `atLeast`). */
  buys(min: number, atLeast = false) {
    const p = buyPct(this.token);
    if (atLeast ? p >= min : p > min) return this;
    this.token = withBuys(this.token, (total) => (atLeast ? Math.ceil((total * min) / 100) : Math.floor((total * min) / 100) + 1));
    this.need('buys', `${atLeast ? 'at least' : 'more than'} ${min}% of trades to be buys`);
    return this;
  }

  /** At least `min` traded, or under `max`. */
  volume(min: number, max = Infinity) {
    const v = this.token.volume24h;
    if (v >= min && v < max) return this;
    this.token.volume24h = v < min ? min * 1.05 : max * 0.95;
    this.need('volume', v < min ? `more than ${fmtLine(min)} traded a day` : `under ${fmtLine(max)} traded a day`);
    return this;
  }
}

/** Not sick, critical or a ghost: deep enough pool, no crash, enough buyers. */
const well = (p: Plan) => p.liquidity(LINES.sickLiquidity).price(LINES.sickDrop).buys(LINES.sickBuys, true);

function planFor(t: TokenMarket, pet: Pet, mood: Mood): Pick<MoodOption, 'needs' | 'orElse' | 'token'> {
  const p = new Plan(t);
  let orElse: string[] = [];
  switch (mood) {
    case 'ghost':
      p.liquidity(0, LINES.ghostLiquidity);
      break;
    case 'critical':
      p.liquidity(LINES.ghostLiquidity, LINES.criticalLiquidity);
      break;
    case 'sick': {
      p.liquidity(LINES.criticalLiquidity);
      const s = makePet(p.token).stats;
      const already = s.health < 35 || p.token.change24h < LINES.sickDrop || s.energy < LINES.sickBuys;
      if (!already) {
        p.price(-Infinity, LINES.sickDrop);
        orElse = [
          `fewer than ${LINES.sickBuys}% of trades being buys (now ${now(t, 'buys')})`,
          `liquidity under ${fmtLine(LINES.sickLiquidity)} (now ${now(t, 'liquidity')})`,
        ];
      }
      break;
    }
    case 'hungry':
      well(p).volume(0, LINES.hungryVolume);
      break;
    case 'happy': {
      well(p).volume(LINES.hungryVolume);
      if (makePet(p.token).mood === 'thriving') p.price(LINES.sickDrop, LINES.thriveRise);
      break;
    }
    case 'thriving':
      p.liquidity(LINES.thriveLiquidity * 1.0001)
        .price(LINES.thriveRise)
        .buys(LINES.thriveBuys)
        .volume(LINES.hungryVolume);
      break;
  }
  if (mood === pet.mood) return { needs: [], orElse: [], token: t };
  return { needs: p.needs, orElse, token: p.token };
}

/** Every mood, best first, with what it would take to get there from today's numbers. */
export function moodPlan(pet: Pet): MoodOption[] {
  return MOOD_ORDER.map((mood) => ({ mood, current: mood === pet.mood, ...planFor(pet.token, pet, mood) }));
}

/** "Two changes away", "One change away", "Right now". */
export function distanceLabel(o: Pick<MoodOption, 'current' | 'needs'>): string {
  if (o.current) return 'Right now';
  const n = o.needs.length;
  return `${n === 1 ? 'One' : n === 2 ? 'Two' : n === 3 ? 'Three' : n} change${n === 1 ? '' : 's'} away`;
}
