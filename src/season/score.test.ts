import { describe, expect, it } from 'vitest';
import type { HistoryEvent, PetDay } from '../pet/history';
import { seasonNumbered } from './calendar';
import { dayPoints, fanPoints, glowPoints, milestonePoints, scoreSeason, seasonChange } from './score';

const S1 = seasonNumbered(1);
const DAY = 86_400;

const day = (i: number, close: number, mood: PetDay['mood'] = 'happy'): PetDay => ({
  t: S1.start + i * DAY,
  close,
  changePct: 0,
  volume: 10_000,
  holders: null,
  marketCapUsd: 0,
  stage: 'Baby',
  mood,
});
const event = (i: number, kind: HistoryEvent['kind'], tag: string): HistoryEvent => ({ t: S1.start + i * DAY, kind, tag, text: '' });

describe('season points', () => {
  it('scores each day by its mood', () => {
    const p = dayPoints([day(0, 1, 'thriving'), day(1, 1, 'happy'), day(2, 1, 'hungry'), day(3, 1, 'sick'), day(4, 1, 'happy')]);
    expect(p.points).toBe(30 + 20 + 5 + 0 + 20);
    expect(p.detail).toBe('1 day thriving, 2 days happy, 1 day hungry, 1 day sick');
    expect(dayPoints([]).detail).toBe('No days with data yet');
  });

  it('measures the season move from the first close to the last', () => {
    expect(seasonChange([day(0, 2), day(1, 3)])).toBe(50);
    expect(seasonChange([day(0, 2)])).toBeNull();
  });

  it('rewards a glow-up double and caps it, and costs less for a fall', () => {
    expect(glowPoints(25).points).toBe(50);
    expect(glowPoints(400).points).toBe(300);
    expect(glowPoints(-30).points).toBe(-30);
    expect(glowPoints(-90).points).toBe(-90);
    expect(glowPoints(-100).points).toBe(-100);
    expect(glowPoints(12.34).detail).toBe('+12.3% this season');
    expect(glowPoints(null)).toMatchObject({ points: 0, detail: 'Needs two days of prices' });
  });

  it('pays for evolving, new highs and holder parties only', () => {
    const p = milestonePoints([
      event(1, 'evolved', 'EVOLVED'),
      event(2, 'new-high', 'NEW HIGH'),
      event(3, 'best-day', 'BEST DAY'),
      event(4, 'holders-milestone', 'PARTY'),
    ]);
    expect(p.points).toBe(225);
    expect(p.detail).toBe('evolved, new high, party');
  });

  it('counts evolving only once a season', () => {
    const p = milestonePoints([event(1, 'evolved', 'EVOLVED'), event(2, 'shrank', 'SHRANK'), event(3, 'evolved', 'EVOLVED')]);
    expect(p).toMatchObject({ points: 100, detail: 'evolved' });
  });

  it('counts fan actions', () => {
    expect(fanPoints({ cheers: 3, tips: 2, collects: 1 })).toMatchObject({ points: 130, detail: '3 cheers, 2 tips, 1 collect' });
    expect(fanPoints({ cheers: 0, tips: 0, collects: 0 }).detail).toBe('No cheers yet');
  });

  it('adds it up, ignoring days and events from other seasons', () => {
    const days = [{ ...day(-2, 1, 'thriving') }, day(0, 1, 'thriving'), day(1, 1.5, 'happy'), { ...day(40, 9, 'thriving') }];
    const events = [event(-1, 'evolved', 'EVOLVED'), event(1, 'new-high', 'NEW HIGH')];
    const s = scoreSeason({ days, events }, S1, { cheers: 1, tips: 0, collects: 0 });
    expect(s.days).toBe(2);
    expect(s.changePct).toBe(50);
    expect(s.parts.map((p) => p.points)).toEqual([50, 100, 50, 10]);
    expect(s.total).toBe(210);
  });

  it('never goes below zero', () => {
    const s = scoreSeason({ days: [day(0, 10, 'sick'), day(1, 1, 'sick')], events: [] }, S1);
    expect(s.total).toBe(0);
  });

  it('scores a pet with no history as zero', () => {
    expect(scoreSeason(null, S1).total).toBe(0);
  });
});
