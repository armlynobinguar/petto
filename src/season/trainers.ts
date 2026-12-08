/**
 * Trainers: the wallets that cheered, tipped and collected pets this season, read back from the
 * tip jar on devnet. A trainer earns what their actions gave the pets (see FAN_POINTS), so the
 * board shows who did the most for the zoo.
 */
import type { PetAction } from '../actions/feed';
import { BOARD_SIZE, ranked, type TrainerEntry } from './board';
import { inSeason, type Season } from './calendar';
import { FAN_POINTS, NO_FANS, type FanCounts } from './score';

/** The actions taken during `season`. */
export const seasonActions = (actions: readonly PetAction[], season: Season) => actions.filter((a) => inSeason(season, Math.floor(a.at / 1000)));

/** Cheers, tips and collects per pet, from actions already limited to one season. */
export function fanCountsByPet(actions: readonly PetAction[]): Map<string, FanCounts> {
  const out = new Map<string, FanCounts>();
  for (const a of actions) {
    const c = out.get(a.mint) ?? { ...NO_FANS };
    if (a.kind === 'cheer') c.cheers++;
    if (a.kind === 'tip') c.tips++;
    if (a.kind === 'collect') c.collects++;
    out.set(a.mint, c);
  }
  return out;
}

/** The trainers board, from actions already limited to one season. Ties go to the bigger tipper. */
export function rankTrainers(actions: readonly PetAction[], size = BOARD_SIZE): TrainerEntry[] {
  const rows = new Map<string, Omit<TrainerEntry, 'rank'> & { backed: Map<string, number> }>();
  for (const a of actions) {
    const r = rows.get(a.fan) ?? { wallet: a.fan, points: 0, cheers: 0, tips: 0, collects: 0, tippedLamports: 0, topPet: null, backed: new Map() };
    if (a.kind === 'cheer') r.cheers++;
    if (a.kind === 'tip') {
      r.tips++;
      r.tippedLamports += a.lamports;
    }
    if (a.kind === 'collect') r.collects++;
    r.points += FAN_POINTS[`${a.kind}s`];
    r.backed.set(a.mint, (r.backed.get(a.mint) ?? 0) + 1);
    rows.set(a.fan, r);
  }
  const done = [...rows.values()].map(({ backed, ...r }) => {
    let top: [string, number] | null = null;
    for (const b of backed) if (!top || b[1] > top[1]) top = b;
    return { ...r, topPet: top?.[0] ?? null };
  });
  return ranked(done, (a, b) => b.tippedLamports - a.tippedLamports || a.wallet.localeCompare(b.wallet)).slice(0, size);
}
