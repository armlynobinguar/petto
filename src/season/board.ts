/**
 * The season leaderboards: pets ranked by their season points, and trainers (the wallets that
 * cheered, tipped and collected pets) ranked by what they gave.
 *
 * Plain JSON, so the server builds a board once and the page, the Arena and the chat read it.
 */
import type { Pet, Stage } from '../pet/engine';
import type { AccessoryId, Mood, SpeciesId } from '../pet/species';
import type { Season } from './calendar';
import type { SeasonScore, ScorePart } from './score';

export interface PetEntry {
  rank: number;
  mint: string;
  name: string;
  symbol: string;
  species: SpeciesId;
  mood: Mood;
  stage: Stage;
  accessory: AccessoryId | null;
  points: number;
  parts: ScorePart[];
  changePct: number | null;
}

export interface TrainerEntry {
  rank: number;
  wallet: string;
  points: number;
  cheers: number;
  tips: number;
  collects: number;
  tippedLamports: number;
  /** The pet this trainer backed most this season. */
  topPet: string | null;
}

export interface SeasonBoard {
  season: Season;
  /** Milliseconds since the epoch. */
  updatedAt: number;
  pets: PetEntry[];
  /** Null when devnet couldn't be read; the pets board still stands. */
  trainers: TrainerEntry[] | null;
}

/** How many rows a board keeps. */
export const BOARD_SIZE = 25;

/**
 * Sorts by points, best first, and numbers the rows. Equal points share a rank and the next rank
 * skips ahead (1, 2, 2, 4), and `tiebreak` only decides the order within a shared rank.
 */
export function ranked<T extends { points: number }>(rows: readonly T[], tiebreak: (a: T, b: T) => number = () => 0): (T & { rank: number })[] {
  const sorted = [...rows].sort((a, b) => b.points - a.points || tiebreak(a, b));
  let rank = 0;
  return sorted.map((row, i) => {
    if (i === 0 || row.points !== sorted[i - 1].points) rank = i + 1;
    return { ...row, rank };
  });
}

export function petEntry(pet: Pet, score: SeasonScore): Omit<PetEntry, 'rank'> {
  return {
    mint: pet.token.address,
    name: pet.name,
    symbol: pet.token.symbol,
    species: pet.species,
    mood: pet.mood,
    stage: pet.stage,
    accessory: pet.accessory,
    points: score.total,
    parts: score.parts,
    changePct: score.changePct,
  };
}

/** The pets board: best first, ties broken by the bigger glow-up, then by name. */
export function rankPets(rows: readonly Omit<PetEntry, 'rank'>[], size = BOARD_SIZE): PetEntry[] {
  return ranked(rows, (a, b) => (b.changePct ?? -Infinity) - (a.changePct ?? -Infinity) || a.name.localeCompare(b.name)).slice(0, size);
}

/** 🥇🥈🥉 for the podium, the number for everyone else. */
export function medal(rank: number): string {
  return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank);
}

/** A pet's row on a board, if it made it. */
export const findPet = (board: SeasonBoard | null | undefined, mint: string) => board?.pets.find((p) => p.mint === mint) ?? null;
