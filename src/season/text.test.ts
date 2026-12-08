import { describe, expect, it } from 'vitest';
import { gaveLine, partsLine } from './text';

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
