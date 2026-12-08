import { describe, expect, it } from 'vitest';
import type { PetAction } from '../actions/feed';
import { seasonNumbered } from './calendar';
import { fanCountsByPet, rankTrainers, seasonActions } from './trainers';

const S1 = seasonNumbered(1);
const ANA = 'AnaWa11et1111111111111111111111111111111111';
const BETO = 'BetoWa11et111111111111111111111111111111111';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

let n = 0;
const act = (fan: string, kind: PetAction['kind'], mint: string, lamports = 0, at = (S1.start + 3600) * 1000): PetAction => ({
  signature: `s${n++}`,
  fan,
  kind,
  mint,
  lamports,
  at,
});

describe('trainers', () => {
  it('keeps only the season’s actions', () => {
    const actions = [act(ANA, 'cheer', BONK), act(ANA, 'cheer', BONK, 0, (S1.start - 10) * 1000), act(ANA, 'cheer', BONK, 0, S1.end * 1000)];
    expect(seasonActions(actions, S1)).toHaveLength(1);
  });

  it('counts actions per pet', () => {
    const counts = fanCountsByPet([act(ANA, 'cheer', BONK), act(BETO, 'tip', BONK, 1), act(ANA, 'collect', WIF), act(BETO, 'cheer', BONK)]);
    expect(counts.get(BONK)).toEqual({ cheers: 2, tips: 1, collects: 0 });
    expect(counts.get(WIF)).toEqual({ cheers: 0, tips: 0, collects: 1 });
  });

  it('ranks trainers by what they gave and remembers their favourite pet', () => {
    const board = rankTrainers([
      act(ANA, 'cheer', BONK),
      act(ANA, 'cheer', WIF),
      act(ANA, 'cheer', WIF),
      act(BETO, 'tip', BONK, 50_000_000),
      act(BETO, 'collect', BONK),
    ]);
    expect(board).toEqual([
      { rank: 1, wallet: BETO, points: 75, cheers: 0, tips: 1, collects: 1, tippedLamports: 50_000_000, topPet: BONK },
      { rank: 2, wallet: ANA, points: 30, cheers: 3, tips: 0, collects: 0, tippedLamports: 0, topPet: WIF },
    ]);
  });

  it('breaks a tie in favour of the bigger tipper', () => {
    const board = rankTrainers([act(ANA, 'tip', BONK, 1_000), act(BETO, 'tip', BONK, 9_000)]);
    expect(board.map((t) => [t.wallet, t.rank])).toEqual([
      [BETO, 1],
      [ANA, 1],
    ]);
  });

  it('is empty when nobody did anything', () => {
    expect(rankTrainers([])).toEqual([]);
  });
});
