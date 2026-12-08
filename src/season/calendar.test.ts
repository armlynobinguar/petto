import { describe, expect, it } from 'vitest';
import { daysLeft, endsLabel, inSeason, seasonAt, seasonNumbered } from './calendar';

const at = (iso: string) => Date.parse(iso);

describe('seasons', () => {
  it('starts Season 1 in December 2026', () => {
    const s = seasonAt(at('2026-12-08T10:00:00Z'));
    expect(s).toMatchObject({ number: 1, label: 'SEASON 1', month: 'DEC 2026' });
    expect(s.start).toBe(at('2026-12-01T00:00:00Z') / 1000);
    expect(s.end).toBe(at('2027-01-01T00:00:00Z') / 1000);
  });

  it('rolls over at UTC midnight on the 1st, across years', () => {
    expect(seasonAt(at('2026-12-31T23:59:59Z')).number).toBe(1);
    expect(seasonAt(at('2027-01-01T00:00:00Z'))).toMatchObject({ number: 2, month: 'JAN 2027' });
    expect(seasonAt(at('2027-12-15T00:00:00Z'))).toMatchObject({ number: 13, month: 'DEC 2027' });
  });

  it('treats anything before launch as Season 1', () => {
    expect(seasonAt(at('2026-11-20T00:00:00Z')).number).toBe(1);
    expect(seasonNumbered(0).number).toBe(1);
  });

  it('counts days left, including today', () => {
    const s = seasonNumbered(1);
    expect(daysLeft(s, at('2026-12-08T10:00:00Z'))).toBe(24);
    expect(daysLeft(s, at('2026-12-31T23:00:00Z'))).toBe(1);
    expect(daysLeft(s, at('2027-01-02T00:00:00Z'))).toBe(0);
  });

  it('knows what falls inside a season', () => {
    const s = seasonNumbered(1);
    expect(inSeason(s, s.start)).toBe(true);
    expect(inSeason(s, s.end - 1)).toBe(true);
    expect(inSeason(s, s.end)).toBe(false);
    expect(inSeason(s, s.start - 1)).toBe(false);
  });

  it('labels when a season ends', () => {
    expect(endsLabel(seasonNumbered(1))).toBe('Ends 1 Jan');
    expect(endsLabel(seasonNumbered(2))).toBe('Ends 1 Feb');
  });
});
