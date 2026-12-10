import { fmtPct, fmtUsd, type Pet } from './engine';

export interface Round {
  name: string;
  a: string;
  b: string;
  winner: 'a' | 'b' | 'tie';
}

/** Three rounds on the last 24h; best of three wins. */
export function battle(a: Pet, b: Pet): { rounds: Round[]; winner: Pet | null } {
  const cmp = (x: number, y: number): Round['winner'] => (x > y ? 'a' : y > x ? 'b' : 'tie');
  const rounds: Round[] = [
    { name: 'PRICE 24H', a: fmtPct(a.token.change24h), b: fmtPct(b.token.change24h), winner: cmp(a.token.change24h, b.token.change24h) },
    { name: 'VOLUME', a: fmtUsd(a.token.volume24h), b: fmtUsd(b.token.volume24h), winner: cmp(a.token.volume24h, b.token.volume24h) },
    { name: 'BUY PRESSURE', a: `${Math.round(a.stats.energy)}%`, b: `${Math.round(b.stats.energy)}%`, winner: cmp(a.stats.energy, b.stats.energy) },
  ];
  const score = rounds.reduce((s, r) => s + (r.winner === 'a' ? 1 : r.winner === 'b' ? -1 : 0), 0);
  return { rounds, winner: score > 0 ? a : score < 0 ? b : null };
}

export interface MatchupRow {
  name: string;
  a: string;
  b: string;
  /** Bar lengths, 0 to 100, on one scale per row so the two sides compare. */
  aPct: number;
  bPct: number;
  /** A side whose figure is below zero, drawn in the alarm colour. */
  aDown: boolean;
  bDown: boolean;
  winner: Round['winner'];
}

/** Longest bar, so the row's leader doesn't touch the label. */
const BAR_MAX = 92;

/** Two figures as bar lengths on a shared scale: the bigger magnitude fills the bar. */
export function mirrorPcts(x: number, y: number): [number, number] {
  const ax = Number.isFinite(x) ? Math.abs(x) : 0;
  const ay = Number.isFinite(y) ? Math.abs(y) : 0;
  const top = Math.max(ax, ay);
  if (top === 0) return [0, 0];
  const len = (v: number) => (v === 0 ? 0 : Math.max(4, Math.round((v / top) * BAR_MAX)));
  return [len(ax), len(ay)];
}

const ROW_NAMES = ['Price 24h', 'Volume', 'Buys'];

/** The battle's three rounds as mirrored bars, so the matchup shows before anyone presses Fight. */
export function matchup(a: Pet, b: Pet): MatchupRow[] {
  const figures: [number, number][] = [
    [a.token.change24h, b.token.change24h],
    [a.token.volume24h, b.token.volume24h],
    [a.stats.energy, b.stats.energy],
  ];
  return battle(a, b).rounds.map((r, i) => {
    const [x, y] = figures[i];
    // Buy pressure is already out of 100, so it keeps its own scale.
    const [aPct, bPct] = i === 2 ? [Math.round(Math.max(0, Math.min(100, x))), Math.round(Math.max(0, Math.min(100, y)))] : mirrorPcts(x, y);
    return { name: ROW_NAMES[i], a: r.a, b: r.b, aPct, bPct, aDown: x < 0, bDown: y < 0, winner: r.winner };
  });
}

/** How many of the three rows each side leads, e.g. "Ember leads 2 of 3". */
export function leadLine(a: Pet, b: Pet, rows: readonly MatchupRow[]): string {
  const aw = rows.filter((r) => r.winner === 'a').length;
  const bw = rows.filter((r) => r.winner === 'b').length;
  if (aw === bw) return 'Dead even';
  return aw > bw ? `${a.name} leads ${aw} of ${rows.length}` : `${b.name} leads ${bw} of ${rows.length}`;
}
