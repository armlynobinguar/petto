/**
 * A pet's memory: its last 30 days, rebuilt from the token's daily candles and holder counts.
 *
 * Every day gets a price, a move, a volume, a holder count when CoinGecko has one, a stage and a
 * mood. Notable days become events ("best day", "evolved", "10,000 holders") for the diary and the
 * chat. Pure, so the same history is tested without a network.
 *
 * Daily moods use the data a day has: its move and its volume. Liquidity and buy/sell counts only
 * exist for "now", so a past day is never critical or a ghost; it can be thriving, happy, hungry
 * or sick.
 */
import type { DailyCandle, HolderPoint } from '../lib/parse';
import { fmtNum, fmtPct, fmtPrice, fmtUsd, hash, stageFor, type Pet, type Stage } from './engine';

export type DayMood = 'thriving' | 'happy' | 'hungry' | 'sick';

export interface PetDay {
  /** Start of the UTC day, unix seconds. */
  t: number;
  close: number;
  /** Close against the previous day's close (the first day: against its own open), in %. */
  changePct: number;
  volume: number;
  /** Holder count that day, or the last known before it; null before the first snapshot. */
  holders: number | null;
  /** Market cap that day, scaled from today's by price (supply barely moves day to day). */
  marketCapUsd: number;
  stage: Stage;
  mood: DayMood;
}

export type EventKind = 'hatched' | 'best-day' | 'worst-day' | 'new-high' | 'volume-record' | 'evolved' | 'shrank' | 'holders-milestone' | 'quiet-day';

export interface HistoryEvent {
  t: number;
  kind: EventKind;
  /** Short label for the diary, e.g. "BEST DAY". */
  tag: string;
  /** One line in the pet's voice. */
  text: string;
}

export interface Streak {
  direction: 'up' | 'down';
  days: number;
}

export interface PetHistory {
  days: PetDay[];
  /** Newest first. */
  events: HistoryEvent[];
  /** Price change over the last 7 and 30 days (or as many as there are), in %. */
  change7d: number | null;
  change30d: number | null;
  bestDay: PetDay | null;
  worstDay: PetDay | null;
  /** Highest and lowest close in the window. */
  high: PetDay | null;
  low: PetDay | null;
  avgVolume: number | null;
  holdersChange7d: number | null;
  holdersChange30d: number | null;
  /** Up or down days in a row, ending today. */
  streak: Streak | null;
  /** True when the days were made up for a sample pet. */
  sample: boolean;
}

export const DAY = 86_400;
const STAGES: Stage[] = ['Egg', 'Baby', 'Teen', 'Adult', 'Legend'];
/** Holder counts worth a party. */
export const HOLDER_MILESTONES = [100, 500, 1_000, 5_000, 10_000, 50_000, 100_000, 500_000, 1_000_000];

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
/** The same volume scale as the HUNGER stat: $100 a day is starving, ~$1.6M is full. */
export const dayHunger = (volume: number) => (volume <= 0 ? 0 : clamp(((Math.log10(volume) - 2) / (6.2 - 2)) * 100));

/** A past day's mood from its move and its volume. */
export function dayMood(changePct: number, volume: number): DayMood {
  const hunger = dayHunger(volume);
  if (changePct <= -15) return 'sick';
  if (hunger < 30) return 'hungry';
  if (changePct >= 10 && hunger >= 50) return 'thriving';
  return 'happy';
}

/** The last holder count at or before `t`, from points sorted oldest first. */
export function holdersAt(points: readonly HolderPoint[], t: number): number | null {
  let found: number | null = null;
  for (const p of points) {
    if (p.t > t + DAY - 1) break;
    found = p.holders;
  }
  return found;
}

/** % change from `a` to `b`, or null when it can't be measured. */
const change = (a: number | null | undefined, b: number | null | undefined) => (a && b && a > 0 ? ((b - a) / a) * 100 : null);

export function dayLabel(t: number): string {
  return new Date(t * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function buildDays(pet: Pet, candles: readonly DailyCandle[], holders: readonly HolderPoint[]): PetDay[] {
  const t = pet.token;
  return candles.map((c, i) => {
    const prev = i > 0 ? candles[i - 1].close : c.open;
    const changePct = change(prev, c.close) ?? 0;
    const marketCapUsd = t.priceUsd > 0 ? t.marketCapUsd * (c.close / t.priceUsd) : 0;
    return {
      t: c.t,
      close: c.close,
      changePct,
      volume: c.volume,
      holders: holdersAt(holders, c.t),
      marketCapUsd,
      stage: stageFor({ ...t, marketCapUsd }),
      mood: dayMood(changePct, c.volume),
    };
  });
}

function crossed(before: number, after: number): number | null {
  let hit: number | null = null;
  for (const m of HOLDER_MILESTONES) if (before < m && after >= m) hit = m;
  return hit;
}

export function findEvents(pet: Pet, days: readonly PetDay[]): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  if (!days.length) return events;
  const first = days[0];

  const created = pet.token.poolCreatedAt ? Math.floor(Date.parse(pet.token.poolCreatedAt) / 1000) : NaN;
  if (Number.isFinite(created) && created >= first.t - DAY) {
    events.push({ t: created, kind: 'hatched', tag: 'HATCHED', text: `Hello world! My pool opened and I hatched at ${fmtPrice(first.close)}.` });
  }

  // Best and worst days need a real move to be worth remembering.
  const moves = days.slice(1);
  const best = moves.reduce<PetDay | null>((b, d) => (!b || d.changePct > b.changePct ? d : b), null);
  const worst = moves.reduce<PetDay | null>((w, d) => (!w || d.changePct < w.changePct ? d : w), null);
  if (best && best.changePct >= 5)
    events.push({ t: best.t, kind: 'best-day', tag: 'BEST DAY', text: `My best day this month: ${fmtPct(best.changePct)}! Zoomies all day.` });
  if (worst && worst.changePct <= -5)
    events.push({ t: worst.t, kind: 'worst-day', tag: 'ROUGH DAY', text: `My worst day: ${fmtPct(worst.changePct)}. I hid under the bed.` });

  // A new high only counts after a week of history to beat.
  let high = Math.max(...days.slice(0, 7).map((d) => d.close));
  for (const d of days.slice(7)) {
    if (d.close > high) {
      high = d.close;
      events.push({ t: d.t, kind: 'new-high', tag: 'NEW HIGH', text: `Highest I've been all month: ${fmtPrice(d.close)}. The view up here!` });
    }
  }
  // Keep only the latest new high: one a day in a rally is noise.
  const highs = events.filter((e) => e.kind === 'new-high');
  for (const h of highs.slice(0, -1)) events.splice(events.indexOf(h), 1);

  const busiest = days.reduce((b, d) => (d.volume > b.volume ? d : b), first);
  const avg = days.reduce((s, d) => s + d.volume, 0) / days.length;
  if (days.length >= 7 && busiest.volume >= avg * 2) {
    events.push({ t: busiest.t, kind: 'volume-record', tag: 'FEAST', text: `Biggest feast of the month: ${fmtUsd(busiest.volume)} traded in one day.` });
  }
  const quietest = days.reduce((q, d) => (d.volume < q.volume ? d : q), first);
  if (days.length >= 7 && quietest.volume <= avg / 4) {
    events.push({ t: quietest.t, kind: 'quiet-day', tag: 'QUIET DAY', text: `Only ${fmtUsd(quietest.volume)} traded. Nobody came to play.` });
  }

  for (let i = 1; i < days.length; i++) {
    const a = STAGES.indexOf(days[i - 1].stage);
    const b = STAGES.indexOf(days[i].stage);
    if (b > a)
      events.push({ t: days[i].t, kind: 'evolved', tag: 'EVOLVED', text: `I grew into a ${days[i].stage}! Market cap hit ${fmtUsd(days[i].marketCapUsd)}.` });
    if (b < a)
      events.push({
        t: days[i].t,
        kind: 'shrank',
        tag: 'SHRANK',
        text: `I shrank back to a ${days[i].stage}. Market cap fell to ${fmtUsd(days[i].marketCapUsd)}.`,
      });
    const before = days[i - 1].holders;
    const after = days[i].holders;
    const m = before !== null && after !== null ? crossed(before, after) : null;
    if (m) events.push({ t: days[i].t, kind: 'holders-milestone', tag: 'PARTY', text: `${fmtNum(m)} holders! That's a lot of friends.` });
  }

  return events.sort((x, y) => y.t - x.t);
}

function streakOf(days: readonly PetDay[]): Streak | null {
  const moves = days.slice(1);
  const last = moves[moves.length - 1];
  if (!last || last.changePct === 0) return null;
  const direction = last.changePct > 0 ? 'up' : 'down';
  let n = 0;
  for (let i = moves.length - 1; i >= 0 && (direction === 'up' ? moves[i].changePct > 0 : moves[i].changePct < 0); i--) n++;
  return { direction, days: n };
}

export function buildHistory(pet: Pet, candles: readonly DailyCandle[], holders: readonly HolderPoint[], sample = false): PetHistory {
  const days = buildDays(pet, candles, holders);
  const last = days[days.length - 1];
  const back = (n: number) => days[Math.max(0, days.length - 1 - n)];
  const moves = days.slice(1);
  const known = days.filter((d) => d.holders !== null);
  const holderBack = (n: number) => {
    const target = (last?.t ?? 0) - n * DAY;
    return known.find((d) => d.t >= target)?.holders ?? null;
  };
  return {
    days,
    events: findEvents(pet, days),
    change7d: last ? change(back(7).close, last.close) : null,
    change30d: last ? change(days[0].close, last.close) : null,
    bestDay: moves.length ? moves.reduce((b, d) => (d.changePct > b.changePct ? d : b)) : null,
    worstDay: moves.length ? moves.reduce((w, d) => (d.changePct < w.changePct ? d : w)) : null,
    high: days.length ? days.reduce((h, d) => (d.close > h.close ? d : h)) : null,
    low: days.length ? days.reduce((l, d) => (d.close < l.close ? d : l)) : null,
    avgVolume: days.length ? days.reduce((s, d) => s + d.volume, 0) / days.length : null,
    holdersChange7d: change(holderBack(7), known[known.length - 1]?.holders),
    holdersChange30d: change(known[0]?.holders, known[known.length - 1]?.holders),
    streak: streakOf(days),
    sample,
  };
}

/**
 * Made-up but steady days for sample pets: a gentle walk that ends at today's price and matches
 * today's 24h move, the same for every visit.
 */
export function sampleDailyCandles(pet: Pet, days = 30, now = Date.now()): DailyCandle[] {
  const t = pet.token;
  const today = Math.floor(now / 1000 / DAY) * DAY;
  const seed = hash(t.address);
  const closes: number[] = [t.priceUsd];
  for (let i = 1; i < days; i++) {
    const wiggle = Math.sin((seed % 97) + i * 1.3) * 0.06 + Math.cos(i * 0.7 + (seed % 13)) * 0.03;
    const step = i === 1 ? t.change24h / 100 : wiggle;
    closes.unshift(closes[0] / (1 + step));
  }
  return closes.map((close, i) => ({
    t: today - (days - 1 - i) * DAY,
    open: i ? closes[i - 1] : close,
    high: close * 1.03,
    low: close * 0.97,
    close,
    volume: (t.volume24h || 1_000) * (0.6 + 0.8 * Math.abs(Math.sin(seed + i))),
  }));
}
