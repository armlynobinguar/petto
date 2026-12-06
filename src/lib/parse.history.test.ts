import { describe, expect, it } from 'vitest';
import chart from './__fixtures__/holders_chart.json';
import ohlcv from './__fixtures__/ohlcv_day.json';
import { parseDailyCandles, parseHoldersChart, type HoldersChartResponse, type OhlcvResponse } from './parse';

describe('parseDailyCandles', () => {
  const days = parseDailyCandles(ohlcv as OhlcvResponse);

  it('reads 30 days oldest first', () => {
    expect(days).toHaveLength(30);
    for (let i = 1; i < days.length; i++) expect(days[i].t - days[i - 1].t).toBe(86_400);
  });

  it('keeps the newest day last, with its numbers', () => {
    const last = days[days.length - 1];
    expect(last.t).toBe(1796515200);
    expect(last.close).toBeCloseTo(0.0000017775219299813444, 18);
    expect(last.volume).toBeCloseTo(83753.33, 1);
  });

  it('drops rows without a price and tolerates a missing list', () => {
    expect(parseDailyCandles({ data: { attributes: { ohlcv_list: [[100, 1, 1, 1, 0, 5]] } } })).toEqual([]);
    expect(parseDailyCandles({ data: { attributes: { ohlcv_list: null } } })).toEqual([]);
  });
});

describe('parseHoldersChart', () => {
  const points = parseHoldersChart(chart as HoldersChartResponse);

  it('reads holder counts oldest first, in seconds', () => {
    expect(points).toHaveLength(24);
    expect(points[0]).toEqual({ t: Date.parse('2026-11-07T00:00:00.000Z') / 1000, holders: 1026817 });
    for (let i = 1; i < points.length; i++) expect(points[i].t).toBeGreaterThan(points[i - 1].t);
  });

  it('skips bad rows and tolerates a missing list', () => {
    expect(
      parseHoldersChart({
        data: {
          attributes: {
            token_holders_list: [
              ['nope', 5],
              ['2026-11-07T00:00:00Z', 0],
            ],
          },
        },
      }),
    ).toEqual([]);
    expect(parseHoldersChart({ data: { attributes: {} } })).toEqual([]);
  });
});
