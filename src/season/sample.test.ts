import { describe, expect, it } from 'vitest';
import { sampleBoard } from './sample';

const NOW = Date.parse('2026-12-08T12:00:00Z');

describe('sample board', () => {
  const board = sampleBoard(NOW);

  it('ranks the living sample pets for the current season', () => {
    expect(board.season.number).toBe(1);
    expect(board.pets.length).toBeGreaterThan(3);
    expect(board.pets[0].rank).toBe(1);
    expect(board.pets.every((p) => p.mood !== 'ghost')).toBe(true);
  });

  it('only scores days inside the season', () => {
    // Dec 1 to Dec 8 is eight days: at most 8 × 30 points from good days.
    for (const p of board.pets) expect(p.parts.find((x) => x.id === 'days')!.points).toBeLessThanOrEqual(240);
  });

  it('has no trainers, since sample pets have no real fans', () => {
    expect(board.trainers).toEqual([]);
  });

  it('is the same on every visit', () => {
    expect(sampleBoard(NOW)).toEqual(board);
  });
});
