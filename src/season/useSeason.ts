import { useLive } from '../lib/data';
import type { SeasonBoard } from './board';
import { sampleBoard } from './sample';

/** Refreshes as often as the edge shares the board. */
const SEASON_REFRESH_MS = 10 * 60_000;

async function loadBoard(): Promise<SeasonBoard> {
  const res = await fetch('/api/season', { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`Season board answered ${res.status}`);
  return (await res.json()) as SeasonBoard;
}

/** This season's leaderboards; the sample board when the live one can't load. */
export function useSeason() {
  return useLive<SeasonBoard>(loadBoard, sampleBoard, [], SEASON_REFRESH_MS);
}
