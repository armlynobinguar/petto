import { describe, expect, it } from 'vitest';
import chart from '../lib/__fixtures__/holders_chart.json';
import ohlcv from '../lib/__fixtures__/ohlcv_day.json';
import { parseDailyCandles, parseHoldersChart, type DailyCandle, type HoldersChartResponse, type OhlcvResponse } from '../lib/parse';
import { makePet, type TokenMarket } from './engine';
import { buildDays, buildHistory, DAY, dayMood, findEvents, holdersAt, sampleDailyCandles } from './history';

const T0 = 1_796_515_200 - 29 * DAY;

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Hist111111111111111111111111111111111111111',
  symbol: 'HIST',
  name: 'History',
  priceUsd: 1,
  change1h: 0,
  change24h: 0,
  volume24h: 100_000,
  liquidityUsd: 500_000,
  marketCapUsd: 2_000_000,
  buys24h: 500,
  sells24h: 500,
  poolCreatedAt: '2025-01-01T00:00:00Z',
  ...over,
});

/** Candles from a list of closes, one a day from T0, with a flat volume unless given. */
function candles(closes: number[], volumes: number[] = []): DailyCandle[] {
  return closes.map((close, i) => ({ t: T0 + i * DAY, open: i ? closes[i - 1] : close, high: close, low: close, close, volume: volumes[i] ?? 100_000 }));
}

describe('dayMood', () => {
  it('reads a day from its move and volume', () => {
    expect(dayMood(-20, 1_000_000)).toBe('sick');
    expect(dayMood(0, 500)).toBe('hungry');
    expect(dayMood(15, 1_000_000)).toBe('thriving');
    expect(dayMood(15, 5_000)).toBe('happy');
    expect(dayMood(2, 100_000)).toBe('happy');
  });
});

describe('holdersAt', () => {
  const pts = [
    { t: T0, holders: 100 },
    { t: T0 + 3 * DAY, holders: 130 },
  ];
  it('uses the last snapshot at or before the day', () => {
    expect(holdersAt(pts, T0 - DAY)).toBeNull();
    expect(holdersAt(pts, T0 + DAY)).toBe(100);
    expect(holdersAt(pts, T0 + 3 * DAY)).toBe(130);
    expect(holdersAt(pts, T0 + 9 * DAY)).toBe(130);
  });
});

describe('buildDays', () => {
  it('measures each day against the one before and scales market cap by price', () => {
    const pet = makePet(tok());
    const days = buildDays(pet, candles([1, 1.1, 0.88]), []);
    expect(days.map((d) => Math.round(d.changePct))).toEqual([0, 10, -20]);
    expect(days[1].marketCapUsd).toBeCloseTo(2_200_000, 4);
    expect(days[2].mood).toBe('sick');
    expect(days.every((d) => d.holders === null)).toBe(true);
  });
});

describe('findEvents', () => {
  it('remembers the best and worst days, newest first', () => {
    const pet = makePet(tok());
    const e = findEvents(pet, buildDays(pet, candles([1, 1.2, 1.1, 0.8, 0.85]), []));
    expect(e.map((x) => x.kind)).toEqual(['worst-day', 'best-day']);
    expect(e[1].text).toContain('+20.0%');
  });

  it('ignores small wiggles', () => {
    const pet = makePet(tok());
    expect(findEvents(pet, buildDays(pet, candles([1, 1.01, 1.0, 1.02]), []))).toEqual([]);
  });

  it('notices evolving and shrinking across market-cap stages', () => {
    // $2M is an Adult; at 6x it is a $12M Legend.
    const pet = makePet(tok());
    const kinds = findEvents(pet, buildDays(pet, candles([1, 1, 6, 6, 1]), [])).map((e) => e.kind);
    expect(kinds).toContain('evolved');
    expect(kinds).toContain('shrank');
  });

  it('throws a party when holders cross a milestone', () => {
    const pet = makePet(tok());
    const days = buildDays(pet, candles([1, 1, 1]), [
      { t: T0, holders: 9_800 },
      { t: T0 + 2 * DAY, holders: 10_200 },
    ]);
    const party = findEvents(pet, days).find((e) => e.kind === 'holders-milestone');
    expect(party?.text).toBe("10,000 holders! That's a lot of friends.");
  });

  it('keeps one new high, the latest, after a week of history', () => {
    const pet = makePet(tok());
    const closes = [1, 1, 1, 1, 1, 1, 1, 1.01, 1.02, 1.03];
    const highs = findEvents(pet, buildDays(pet, candles(closes), [])).filter((e) => e.kind === 'new-high');
    expect(highs).toHaveLength(1);
    expect(highs[0].t).toBe(T0 + 9 * DAY);
  });

  it('marks the feast and the quiet day', () => {
    const pet = makePet(tok());
    const vols = [100_000, 100_000, 900_000, 100_000, 100_000, 10_000, 100_000, 100_000];
    const kinds = findEvents(
      pet,
      buildDays(
        pet,
        candles(
          vols.map(() => 1),
          vols,
        ),
        [],
      ),
    ).map((e) => e.kind);
    expect(kinds).toContain('volume-record');
    expect(kinds).toContain('quiet-day');
  });

  it('remembers hatching when the pool opened inside the window', () => {
    const pet = makePet(tok({ poolCreatedAt: new Date((T0 + 3600) * 1000).toISOString() }));
    expect(findEvents(pet, buildDays(pet, candles([1, 1]), [])).map((e) => e.kind)).toContain('hatched');
  });
});

describe('buildHistory on live BONK data', () => {
  const days = parseDailyCandles(ohlcv as OhlcvResponse);
  const holders = parseHoldersChart(chart as HoldersChartResponse);
  const last = days[days.length - 1];
  const pet = makePet(tok({ address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', priceUsd: last.close, marketCapUsd: 155_000_000 }));
  const h = buildHistory(pet, days, holders);

  it('summarises the month', () => {
    expect(h.days).toHaveLength(30);
    expect(h.change30d).toBeCloseTo(((last.close - days[0].close) / days[0].close) * 100, 8);
    expect(h.high!.close).toBe(Math.max(...days.map((d) => d.close)));
    expect(h.low!.close).toBe(Math.min(...days.map((d) => d.close)));
    expect(h.bestDay!.changePct).toBeGreaterThan(h.worstDay!.changePct);
    expect(h.avgVolume).toBeGreaterThan(0);
    expect(h.sample).toBe(false);
  });

  it('tracks holders over the month', () => {
    expect(h.holdersChange30d).not.toBeNull();
    expect(h.days[h.days.length - 1].holders).toBeGreaterThan(1_000_000);
  });

  it('ends with a streak', () => {
    expect(h.streak?.days).toBeGreaterThanOrEqual(1);
  });

  it('lists events newest first', () => {
    for (let i = 1; i < h.events.length; i++) expect(h.events[i].t).toBeLessThanOrEqual(h.events[i - 1].t);
  });
});

describe('buildHistory with nothing to remember', () => {
  it('is empty but safe', () => {
    const h = buildHistory(makePet(tok()), [], []);
    expect(h).toMatchObject({ days: [], events: [], change7d: null, change30d: null, bestDay: null, high: null, streak: null, holdersChange30d: null });
  });
});

describe('sampleDailyCandles', () => {
  it("ends at today's price and matches today's move, the same every time", () => {
    const pet = makePet(tok({ priceUsd: 2, change24h: 10 }));
    const now = Date.parse('2026-12-06T12:00:00Z');
    const a = sampleDailyCandles(pet, 30, now);
    expect(a).toHaveLength(30);
    expect(a[29].close).toBe(2);
    expect(((a[29].close - a[28].close) / a[28].close) * 100).toBeCloseTo(10, 8);
    expect(a[29].t).toBe(Date.parse('2026-12-06T00:00:00Z') / 1000);
    expect(sampleDailyCandles(pet, 30, now)).toEqual(a);
  });
});
