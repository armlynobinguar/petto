/** Board lines in plain words, shared by the season page, the Arena and the profile card. */
import { fmtSol } from '../actions/tips';
import { fmtNum, shortAddr } from '../pet/engine';
import type { PetEntry, TrainerEntry } from './board';
import { FAN_POINTS } from './score';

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

export interface FeedLine {
  text: string;
  /** Trainer points this line earned, or null for lines that earned none. */
  points: number | null;
}

const times = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * A trainer's season as a short feed for their ID card, built from their row on the trainers
 * board: what they gave, the points each earned, and the pet they backed most.
 */
export function trainerFeed(t: Pick<TrainerEntry, 'cheers' | 'tips' | 'collects' | 'tippedLamports' | 'topPet'>, names?: Map<string, string>): FeedLine[] {
  const lines: FeedLine[] = [];
  if (t.cheers) lines.push({ text: `Cheered ${times(t.cheers, 'time', 'times')}`, points: t.cheers * FAN_POINTS.cheers });
  if (t.tips) lines.push({ text: `Tipped ${times(t.tips, 'time', 'times')}, ${fmtSol(t.tippedLamports)} in all`, points: t.tips * FAN_POINTS.tips });
  if (t.collects) lines.push({ text: `Collected ${times(t.collects, 'pet', 'pets')} on devnet`, points: t.collects * FAN_POINTS.collects });
  if (t.topPet) lines.push({ text: `Backs ${names?.get(t.topPet) ?? shortAddr(t.topPet)} the most`, points: null });
  return lines;
}

/** A wallet's row on the trainers board, if it made it. */
export const findTrainer = (trainers: readonly TrainerEntry[] | null | undefined, wallet: string | null | undefined) =>
  (wallet && trainers?.find((t) => t.wallet === wallet)) || null;
