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
