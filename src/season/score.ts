/**
 * Season points: how well a pet did this month, from data anyone can check.
 *
 * - Good days: every day of the season scores by its mood (thriving 30, happy 20, hungry 5,
 *   sick 0), so a pet that stays healthy all month beats one that spiked once.
 * - Glow-up: 2 points per % the price rose from the season's first close to its last, capped at
 *   300; a fall costs 1 point per %, down to -100.
 * - Milestones: evolving (+100, once a season, so bobbing across a stage line doesn't farm points),
 *   a new monthly high (+50) or a holder milestone (+75) this season.
 * - Fans: every cheer (+10), tip (+25) and collect (+50) from the pet's Blink, read from devnet.
 *
 * Pure, so the server board, the profile card and the chat all score the same way.
 */
import type { EventKind, HistoryEvent, PetDay, PetHistory } from '../pet/history';
import { inSeason, type Season } from './calendar';

export const DAY_POINTS: Record<PetDay['mood'], number> = { thriving: 30, happy: 20, hungry: 5, sick: 0 };
export const GLOW_PER_PCT = 2;
export const GLOW_MAX = 300;
export const GLOW_MIN = -100;
export const MILESTONE_POINTS: Partial<Record<EventKind, number>> = { evolved: 100, 'new-high': 50, 'holders-milestone': 75 };
export const FAN_POINTS = { cheers: 10, tips: 25, collects: 50 } as const;

export interface FanCounts {
  cheers: number;
  tips: number;
  collects: number;
}

export const NO_FANS: FanCounts = { cheers: 0, tips: 0, collects: 0 };

export type PartId = 'days' | 'glow' | 'milestones' | 'fans';

export interface ScorePart {
  id: PartId;
  label: string;
  points: number;
  /** How the points were earned, in plain words. */
  detail: string;
}

export interface SeasonScore {
  total: number;
  parts: ScorePart[];
  /** Days of the season with data. */
  days: number;
  /** Price change over the season so far, in %, or null with under two days. */
  changePct: number | null;
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function dayPoints(days: readonly PetDay[]): ScorePart {
  const counts = new Map<PetDay['mood'], number>();
  for (const d of days) counts.set(d.mood, (counts.get(d.mood) ?? 0) + 1);
  const points = days.reduce((s, d) => s + DAY_POINTS[d.mood], 0);
  const detail = days.length
    ? (['thriving', 'happy', 'hungry', 'sick'] as const)
        .filter((m) => counts.get(m))
        .map((m) => `${plural(counts.get(m)!, 'day')} ${m}`)
        .join(', ')
    : 'No days with data yet';
  return { id: 'days', label: 'Good days', points, detail };
}

/** % from the first close to the last, when there are two days to compare. */
export function seasonChange(days: readonly PetDay[]): number | null {
  if (days.length < 2 || days[0].close <= 0) return null;
  return ((days[days.length - 1].close - days[0].close) / days[0].close) * 100;
}

export function glowPoints(changePct: number | null): ScorePart {
  if (changePct === null) return { id: 'glow', label: 'Glow-up', points: 0, detail: 'Needs two days of prices' };
  const raw = changePct >= 0 ? changePct * GLOW_PER_PCT : changePct;
  const points = Math.round(Math.max(GLOW_MIN, Math.min(GLOW_MAX, raw)));
  const pct = `${changePct >= 0 ? '+' : '−'}${Math.abs(changePct).toFixed(1)}%`;
  return { id: 'glow', label: 'Glow-up', points, detail: `${pct} this season` };
}

export function milestonePoints(events: readonly HistoryEvent[]): ScorePart {
  // Evolving counts once: a pet hovering at a stage line would otherwise evolve every other day.
  const hits = events.filter((e, i) => MILESTONE_POINTS[e.kind] && (e.kind !== 'evolved' || events.findIndex((x) => x.kind === 'evolved') === i));
  const points = hits.reduce((s, e) => s + (MILESTONE_POINTS[e.kind] ?? 0), 0);
  const detail = hits.length ? hits.map((e) => e.tag.toLowerCase()).join(', ') : 'None yet';
  return { id: 'milestones', label: 'Milestones', points, detail };
}

export function fanPoints(fans: FanCounts): ScorePart {
  const points = fans.cheers * FAN_POINTS.cheers + fans.tips * FAN_POINTS.tips + fans.collects * FAN_POINTS.collects;
  const bits = [fans.cheers && plural(fans.cheers, 'cheer'), fans.tips && plural(fans.tips, 'tip'), fans.collects && plural(fans.collects, 'collect')].filter(
    Boolean,
  );
  return { id: 'fans', label: 'Fans', points, detail: bits.length ? bits.join(', ') : 'No cheers yet' };
}

/** A pet's points for `season`, from its history (days and events outside the season are ignored). */
export function scoreSeason(history: Pick<PetHistory, 'days' | 'events'> | null, season: Season, fans: FanCounts = NO_FANS): SeasonScore {
  const days = (history?.days ?? []).filter((d) => inSeason(season, d.t));
  const events = (history?.events ?? []).filter((e) => inSeason(season, e.t));
  const changePct = seasonChange(days);
  const parts = [dayPoints(days), glowPoints(changePct), milestonePoints(events), fanPoints(fans)];
  return {
    total: Math.max(
      0,
      parts.reduce((s, p) => s + p.points, 0),
    ),
    parts,
    days: days.length,
    changePct,
  };
}
