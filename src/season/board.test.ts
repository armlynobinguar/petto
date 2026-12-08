import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { seasonNumbered } from './calendar';
import { findPet, medal, petEntry, rankPets, ranked } from './board';
import { scoreSeason } from './score';

const token = (address: string, symbol: string): TokenMarket => ({
  address,
  symbol,
  name: symbol,
  priceUsd: 1,
  change1h: 0,
  change24h: 0,
  volume24h: 50_000,
  liquidityUsd: 100_000,
  marketCapUsd: 500_000,
  buys24h: 10,
  sells24h: 10,
});

const row = (name: string, points: number, changePct: number | null = 0) => ({
  ...petEntry(makePet(token(name, name), name), scoreSeason(null, seasonNumbered(1))),
  points,
  changePct,
});

describe('ranking', () => {
  it('ranks best first and lets ties share a rank', () => {
    const out = ranked([
      { id: 'a', points: 5 },
      { id: 'b', points: 9 },
      { id: 'c', points: 5 },
      { id: 'd', points: 1 },
    ]);
    expect(out.map((r) => [r.id, r.rank])).toEqual([
      ['b', 1],
      ['a', 2],
      ['c', 2],
      ['d', 4],
    ]);
  });

  it('orders tied pets by glow-up, then by name', () => {
    const out = rankPets([row('Zed', 100, 5), row('Amy', 100, 5), row('Bo', 100, 20), row('Cy', 100, null)]);
    expect(out.map((p) => p.name)).toEqual(['Bo', 'Amy', 'Zed', 'Cy']);
    expect(out.every((p) => p.rank === 1)).toBe(true);
  });

  it('keeps only the top of the board', () => {
    const rows = Array.from({ length: 30 }, (_, i) => row(`P${i}`, i));
    expect(rankPets(rows).length).toBe(25);
    expect(rankPets(rows, 3).map((p) => p.points)).toEqual([29, 28, 27]);
  });

  it('builds a row from a pet and its score', () => {
    const pet = makePet(token('BONKmint', 'BONK'), 'Bonky');
    const entry = petEntry(pet, scoreSeason(null, seasonNumbered(1), { cheers: 2, tips: 0, collects: 0 }));
    expect(entry).toMatchObject({ mint: 'BONKmint', name: 'Bonky', symbol: 'BONK', species: 'puppo', points: 20 });
    expect(entry.parts.map((p) => p.id)).toEqual(['days', 'glow', 'milestones', 'fans']);
  });

  it('hands out medals to the podium', () => {
    expect([1, 2, 3, 4].map(medal)).toEqual(['🥇', '🥈', '🥉', '4']);
  });

  it('finds a pet on a board', () => {
    const board = { season: seasonNumbered(1), updatedAt: 0, pets: rankPets([row('A', 3)]), trainers: null };
    expect(findPet(board, 'A')?.rank).toBe(1);
    expect(findPet(board, 'B')).toBeNull();
    expect(findPet(null, 'A')).toBeNull();
  });
});
