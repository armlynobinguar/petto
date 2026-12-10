import { describe, expect, it } from 'vitest';
import type { TrainerEntry } from './board';
import { findTrainer, gaveLine, partsLine, trainerFeed } from './text';

describe('board text', () => {
  it('lists where points came from, skipping zeros', () => {
    const parts = [
      { id: 'days' as const, label: 'Good days', points: 1400, detail: '' },
      { id: 'glow' as const, label: 'Glow-up', points: -12, detail: '' },
      { id: 'milestones' as const, label: 'Milestones', points: 0, detail: '' },
      { id: 'fans' as const, label: 'Fans', points: 10, detail: '' },
    ];
    expect(partsLine({ parts })).toBe('Good days 1,400 · Glow-up −12 · Fans 10');
    expect(partsLine({ parts: [] })).toBe('');
  });

  it('says what a trainer gave', () => {
    expect(gaveLine({ cheers: 3, tips: 1, collects: 1, tippedLamports: 50_000_000 })).toBe('3 cheers · 1 tip (0.05 SOL) · 1 collect');
    expect(gaveLine({ cheers: 1, tips: 2, collects: 0, tippedLamports: 20_000_000 })).toBe('1 cheer · 2 tips (0.02 SOL)');
  });
});

const MINT = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const trainer = (over: Partial<TrainerEntry> = {}): TrainerEntry => ({
  rank: 1,
  wallet: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
  points: 0,
  cheers: 0,
  tips: 0,
  collects: 0,
  tippedLamports: 0,
  topPet: null,
  ...over,
});

describe('trainerFeed', () => {
  it('turns a board row into lines with the points each earned', () => {
    const names = new Map([[MINT, 'Ember ($BONK)']]);
    expect(trainerFeed(trainer({ cheers: 4, tips: 2, collects: 1, tippedLamports: 60_000_000, topPet: MINT }), names)).toEqual([
      { text: 'Cheered 4 times', points: 40 },
      { text: 'Tipped 2 times, 0.06 SOL in all', points: 50 },
      { text: 'Collected 1 pet on devnet', points: 50 },
      { text: 'Backs Ember ($BONK) the most', points: null },
    ]);
  });

  it('uses singulars, skips what they did not do, and shortens unknown pets', () => {
    expect(trainerFeed(trainer({ cheers: 1, topPet: MINT }))).toEqual([
      { text: 'Cheered 1 time', points: 10 },
      { text: 'Backs DezX…B263 the most', points: null },
    ]);
    expect(trainerFeed(trainer({ collects: 3 }))).toEqual([{ text: 'Collected 3 pets on devnet', points: 150 }]);
  });

  it('is empty for a trainer who has done nothing', () => {
    expect(trainerFeed(trainer())).toEqual([]);
  });
});

describe('findTrainer', () => {
  const rows = [trainer({ wallet: 'A' }), trainer({ wallet: 'B', rank: 2 })];
  it('finds a wallet on the board', () => {
    expect(findTrainer(rows, 'B')?.rank).toBe(2);
  });
  it('is null when the wallet, the board or the row is missing', () => {
    expect(findTrainer(rows, 'C')).toBeNull();
    expect(findTrainer(rows, null)).toBeNull();
    expect(findTrainer(null, 'A')).toBeNull();
  });
});
