/**
 * A pet's season points as a mix: what share came from good days, the glow-up, milestones and
 * fans. The season board draws it as one four-colour bar per row.
 */
import type { PartId, ScorePart } from './score';

export const MIX_COLOR: Record<PartId, string> = {
  days: 'var(--mint)',
  glow: 'var(--sky)',
  milestones: 'var(--lilac)',
  fans: 'var(--pink)',
};

export const MIX_ORDER: readonly PartId[] = ['days', 'glow', 'milestones', 'fans'];

export interface MixSlice {
  id: PartId;
  label: string;
  points: number;
  /** Whole %, and the slices add up to exactly 100. */
  pct: number;
}

/**
 * Each part's share of the points it earned. Parts that lost points (a falling glow-up) or earned
 * none are left out, since a bar can't show less than nothing. Rounds by largest remainder, so the
 * shares always add up to 100.
 */
export function pointsMix(parts: readonly ScorePart[]): MixSlice[] {
  const earned = MIX_ORDER.map((id) => parts.find((p) => p.id === id)).filter((p): p is ScorePart => !!p && p.points > 0);
  const total = earned.reduce((s, p) => s + p.points, 0);
  if (!total) return [];
  const raw = earned.map((p) => (p.points / total) * 100);
  const pcts = raw.map(Math.floor);
  let left = 100 - pcts.reduce((s, n) => s + n, 0);
  const byRemainder = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of byRemainder) {
    if (left <= 0) break;
    pcts[i]++;
    left--;
  }
  return earned.map((p, i) => ({ id: p.id, label: p.label, points: p.points, pct: pcts[i] }));
}

/** "Good days 60%, Glow-up 40%", for screen readers and tooltips. */
export const mixLabel = (mix: readonly MixSlice[]) => (mix.length ? mix.map((m) => `${m.label} ${m.pct}%`).join(', ') : 'No points yet');
