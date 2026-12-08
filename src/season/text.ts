/** Board lines in plain words, shared by the season page, the Arena and the profile card. */
import { fmtSol } from '../actions/tips';
import { fmtNum } from '../pet/engine';
import type { PetEntry, TrainerEntry } from './board';

/** Where a row's points came from, as "Good days 140 · Glow-up 36 · Fans 10". */
export function partsLine(entry: Pick<PetEntry, 'parts'>): string {
  return entry.parts
    .filter((p) => p.points !== 0)
    .map((p) => `${p.label} ${p.points > 0 ? '' : '−'}${fmtNum(Math.abs(p.points))}`)
    .join(' · ');
}

/** "3 cheers · 1 tip (0.05 SOL) · 1 collect" */
export function gaveLine(t: Pick<TrainerEntry, 'cheers' | 'tips' | 'collects' | 'tippedLamports'>): string {
  const bits: string[] = [];
  if (t.cheers) bits.push(`${t.cheers} ${t.cheers === 1 ? 'cheer' : 'cheers'}`);
  if (t.tips) bits.push(`${t.tips} ${t.tips === 1 ? 'tip' : 'tips'} (${fmtSol(t.tippedLamports)})`);
  if (t.collects) bits.push(`${t.collects} ${t.collects === 1 ? 'collect' : 'collects'}`);
  return bits.join(' · ');
}
