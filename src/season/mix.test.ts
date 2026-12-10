import { describe, expect, it } from 'vitest';
import { MIX_COLOR, MIX_ORDER, mixLabel, pointsMix } from './mix';
import type { PartId, ScorePart } from './score';

const part = (id: PartId, points: number): ScorePart => ({
  id,
  label: { days: 'Good days', glow: 'Glow-up', milestones: 'Milestones', fans: 'Fans' }[id],
  points,
  detail: '',
});

describe('pointsMix', () => {
  it('splits the points into whole percentages', () => {
    expect(pointsMix([part('days', 300), part('glow', 100), part('milestones', 50), part('fans', 50)]).map((m) => [m.id, m.pct])).toEqual([
      ['days', 60],
      ['glow', 20],
      ['milestones', 10],
      ['fans', 10],
    ]);
  });

  it('always adds up to 100, rounding by largest remainder', () => {
    const mix = pointsMix([part('days', 1), part('glow', 1), part('fans', 1)]);
    expect(mix.map((m) => m.pct)).toEqual([34, 33, 33]);
    for (const n of [7, 13, 99, 250]) {
      const m = pointsMix([part('days', n), part('glow', 3), part('milestones', 75), part('fans', 10)]);
      expect(m.reduce((s, x) => s + x.pct, 0)).toBe(100);
    }
  });

  it('leaves out parts that lost or earned nothing', () => {
    expect(pointsMix([part('days', 120), part('glow', -40), part('milestones', 0), part('fans', 30)]).map((m) => [m.id, m.pct])).toEqual([
      ['days', 80],
      ['fans', 20],
    ]);
  });

  it('keeps the board order whatever order the parts come in', () => {
    expect(pointsMix([part('fans', 10), part('days', 10)]).map((m) => m.id)).toEqual(['days', 'fans']);
  });

  it('is empty with no points', () => {
    expect(pointsMix([])).toEqual([]);
    expect(pointsMix([part('glow', -100)])).toEqual([]);
  });
});

describe('mix colours and labels', () => {
  it('gives each part its own colour', () => {
    expect(new Set(MIX_ORDER.map((id) => MIX_COLOR[id])).size).toBe(4);
  });

  it('reads the mix out', () => {
    expect(mixLabel(pointsMix([part('days', 3), part('glow', 2)]))).toBe('Good days 60%, Glow-up 40%');
    expect(mixLabel([])).toBe('No points yet');
  });
});
