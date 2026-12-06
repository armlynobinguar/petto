import { describe, expect, it } from 'vitest';
import type { DailyCandle } from '../lib/parse';
import { diaryEntries, DIARY_EVENTS } from './diary';
import { makePet, type TokenMarket } from './engine';
import { buildHistory, DAY } from './history';

const TODAY = Date.parse('2026-12-06T00:00:00Z') / 1000;

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Diary11111111111111111111111111111111111111',
  symbol: 'DRY',
  name: 'Diary',
  priceUsd: 1,
  change1h: 0,
  change24h: 30,
  volume24h: 200_000,
  liquidityUsd: 300_000,
  marketCapUsd: 2_000_000,
  buys24h: 600,
  sells24h: 400,
  poolCreatedAt: new Date((TODAY - 20 * DAY) * 1000).toISOString(),
  ...over,
});

function candles(closes: number[]): DailyCandle[] {
  return closes.map((close, i) => ({
    t: TODAY - (closes.length - 1 - i) * DAY,
    open: i ? closes[i - 1] : close,
    high: close,
    low: close,
    close,
    volume: 100_000,
  }));
}

describe('diaryEntries', () => {
  it("opens with today's line, then the month's moments, dated", () => {
    const pet = makePet(tok());
    const entries = diaryEntries(pet, buildHistory(pet, candles([1, 1, 1.3, 0.9, 1]), []));
    expect(entries[0]).toMatchObject({ when: 'TODAY', tag: 'THRIVING' });
    expect(entries.map((e) => e.tag)).toEqual(['THRIVING', 'ROUGH DAY', 'BEST DAY']);
    expect(entries[1].when).toBe('DEC 5');
  });

  it('keeps at most five memories', () => {
    const pet = makePet(tok());
    const closes = [1, 1.2, 0.9, 6, 1, 1.1, 1, 1, 1.4, 1, 1, 1, 1, 1, 1];
    const h = buildHistory(pet, candles(closes), [
      { t: TODAY - 14 * DAY, holders: 400 },
      { t: TODAY - 10 * DAY, holders: 600 },
      { t: TODAY - 2 * DAY, holders: 1_100 },
    ]);
    expect(h.events.length).toBeGreaterThan(DIARY_EVENTS);
    expect(diaryEntries(pet, h)).toHaveLength(1 + DIARY_EVENTS);
  });

  it('falls back to entries from today alone without a history', () => {
    const pet = makePet(tok());
    expect(diaryEntries(pet, null).map((e) => e.tag)).toEqual(['THRIVING', 'BIG DAY', 'EVOLVED', 'HATCHED']);
    expect(diaryEntries(pet, null)[0].when).toBe(`DAY ${pet.ageDays}`);
  });
});
