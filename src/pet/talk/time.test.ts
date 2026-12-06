import { describe, expect, it } from 'vitest';
import { parsePeriod, periodLabel } from './time';

// Sunday 2026-12-06, mid-afternoon UTC.
const NOW = Date.parse('2026-12-06T15:00:00Z');
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 1000;

describe('parsePeriod', () => {
  it.each([
    ['how was today?', { kind: 'today' }],
    ['how are you right now', { kind: 'today' }],
    ['and yesterday?', { kind: 'yesterday' }],
    ['how was your week', { kind: 'days', days: 7 }],
    ['what happened this month', { kind: 'days', days: 30 }],
    ['how have you been lately', { kind: 'days', days: 30 }],
    ['last 3 days?', { kind: 'days', days: 3 }],
    ['past two weeks', { kind: 'days', days: 14 }],
    ['last 90 days', { kind: 'days', days: 30 }],
  ])('%s', (q, p) => expect(parsePeriod(q, NOW)).toEqual(p));

  it('reads dates, weekdays and "ago"', () => {
    expect(parsePeriod('what happened on Dec 3?', NOW)).toEqual({ kind: 'date', t: day('2026-12-03') });
    expect(parsePeriod('how was 28 november', NOW)).toEqual({ kind: 'date', t: day('2026-11-28') });
    expect(parsePeriod('how was monday', NOW)).toEqual({ kind: 'date', t: day('2026-11-30') });
    expect(parsePeriod('last sunday?', NOW)).toEqual({ kind: 'date', t: day('2026-11-29') });
    expect(parsePeriod('3 days ago', NOW)).toEqual({ kind: 'date', t: day('2026-12-03') });
    expect(parsePeriod('a week ago', NOW)).toEqual({ kind: 'date', t: day('2026-11-29') });
  });

  it('puts a future date in last year', () => {
    expect(parsePeriod('dec 25', NOW)).toEqual({ kind: 'date', t: day('2025-12-25') });
  });

  it('finds no period in a plain question', () => {
    expect(parsePeriod('how many holders do you have', NOW)).toBeNull();
    expect(parsePeriod('are you a monster', NOW)).toBeNull();
    expect(parsePeriod('the last few months were wild', NOW)).toEqual({ kind: 'days', days: 30 });
    expect(parsePeriod('saturn is a planet', NOW)).toBeNull();
  });
});

describe('periodLabel', () => {
  it('says each period in words', () => {
    expect(periodLabel({ kind: 'days', days: 7 })).toBe('this week');
    expect(periodLabel({ kind: 'days', days: 3 })).toBe('the last 3 days');
    expect(periodLabel({ kind: 'date', t: day('2026-12-03') })).toBe('Thu, Dec 3');
  });
});
