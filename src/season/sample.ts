/**
 * A sample board for when the live one can't load (no CoinGecko key, rate limits, offline):
 * the sample pets, scored by the same rules from their made-up month. No trainers, because
 * sample pets have no real fans.
 */
import { MOCK_HOT_EGGS, MOCK_TOKENS } from '../data/mock';
import { makePet } from '../pet/engine';
import { buildHistory, sampleDailyCandles } from '../pet/history';
import { petEntry, rankPets, type SeasonBoard } from './board';
import { seasonAt } from './calendar';
import { scoreSeason } from './score';

export function sampleBoard(now = Date.now()): SeasonBoard {
  const season = seasonAt(now);
  const rows = [...MOCK_TOKENS, ...MOCK_HOT_EGGS]
    .filter((t) => t.liquidityUsd >= 500)
    .map((t) => {
      const pet = makePet(t);
      return petEntry(pet, scoreSeason(buildHistory(pet, sampleDailyCandles(pet, 30, now), [], true), season));
    });
  return { season, updatedAt: now, pets: rankPets(rows), trainers: [] };
}
