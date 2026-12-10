import { describe, expect, it } from 'vitest';
import { MOOD_STAGE, type Mood } from './species';
import { changeTone, sentenceCase, MOOD_NAME, MOOD_ORDER, MOOD_TONE, MOOD_TONE_HEX, moodCountLabel, moodCounts } from './tone';

const MOODS = Object.keys(MOOD_STAGE) as Mood[];

describe('MOOD_TONE', () => {
  it('gives every mood its own colour', () => {
    const tones = MOODS.map((m) => MOOD_TONE[m]);
    expect(new Set(tones).size).toBe(MOODS.length);
    expect(new Set(MOODS.map((m) => MOOD_TONE_HEX[m])).size).toBe(MOODS.length);
  });

  it('maps moods to the design colours', () => {
    expect(MOOD_TONE).toEqual({
      thriving: 'var(--mint)',
      happy: 'var(--sky)',
      hungry: 'var(--gold)',
      sick: 'var(--alarm)',
      critical: 'var(--orange)',
      ghost: 'var(--lilac)',
    });
  });

  it('leaves MOOD_STAGE alone, since share cards, the NFT card and the extension use it', () => {
    expect(MOOD_STAGE).toEqual({ thriving: '#7CF5C4', happy: '#9FD8FF', hungry: '#FFB8D9', sick: '#E9F2B8', critical: '#FF9A8B', ghost: '#DDDDDD' });
  });

  it('names moods in sentence case and orders every mood once', () => {
    for (const m of MOODS) expect(MOOD_NAME[m]).toMatch(/^[A-Z][a-z]+$/);
    expect([...MOOD_ORDER].sort()).toEqual([...MOODS].sort());
  });
});

describe('moodCounts', () => {
  it('counts best mood first and skips empty moods', () => {
    expect(moodCounts(['sick', 'happy', 'happy', 'thriving', 'happy'])).toEqual([
      { mood: 'thriving', count: 1 },
      { mood: 'happy', count: 3 },
      { mood: 'sick', count: 1 },
    ]);
  });

  it('is empty for an empty zoo', () => {
    expect(moodCounts([])).toEqual([]);
  });

  it('labels a count in lower case', () => {
    expect(moodCountLabel({ mood: 'hungry', count: 2 })).toBe('2 hungry');
  });
});

describe('changeTone', () => {
  it.each([
    [4.2, 'up'],
    [-11.4, 'down'],
    [0, 'flat'],
    [0.04, 'flat'],
    [-0.04, 'flat'],
    [null, 'flat'],
    [undefined, 'flat'],
    [Number.NaN, 'flat'],
  ] as const)('%s is %s', (pct, tone) => {
    expect(changeTone(pct)).toBe(tone);
  });
});

describe('sentenceCase', () => {
  it.each([
    ['BEST DAY', 'Best day'],
    ['DEC 6', 'Dec 6'],
    ['TODAY', 'Today'],
    ['day 1', 'Day 1'],
    ['', ''],
  ])('%s → %s', (input, out) => {
    expect(sentenceCase(input)).toBe(out);
  });
});
