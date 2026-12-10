import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from './engine';
import { buyShare, receipts, vitals } from './vitals';

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  name: 'Bonk',
  symbol: 'BONK',
  priceUsd: 0.00002,
  change1h: 0.5,
  change24h: 4.2,
  volume24h: 8_400_000,
  liquidityUsd: 1_400_000,
  marketCapUsd: 1_500_000_000,
  buys24h: 510,
  sells24h: 490,
  holders: 1_021_312,
  top10HolderPct: 31.6,
  poolCreatedAt: new Date(Date.now() - 400 * 864e5).toISOString(),
  ...over,
});

describe('buyShare', () => {
  it('rounds the share of buys', () => {
    expect(buyShare(51, 49)).toBe(51);
    expect(buyShare(2, 1)).toBe(67);
  });
  it('is null with no trades', () => {
    expect(buyShare(0, 0)).toBeNull();
  });
});

describe('vitals', () => {
  it('leads every tile with the real figure behind it', () => {
    const v = vitals(makePet(tok()));
    expect(v.map((x) => [x.label, x.value])).toEqual([
      ['Health', 'Liq $1.4M'],
      ['Hunger', 'Vol $8.4M'],
      ['Mood', '+4.2% 24h'],
      ['Family', '1,021,312 holders'],
      ['Energy', '51% buys'],
    ]);
  });

  it('only marks the mood tile as a change', () => {
    const v = vitals(makePet(tok({ change24h: -11.4 })));
    expect(v.find((x) => x.id === 'mood')!.change).toBe(-11.4);
    expect(v.filter((x) => x.change !== null)).toHaveLength(1);
  });

  it('keeps meters between 0 and 100', () => {
    for (const x of vitals(makePet(tok()))) {
      expect(x.pct).toBeGreaterThanOrEqual(0);
      expect(x.pct).toBeLessThanOrEqual(100);
    }
  });

  it('falls back when holders are unknown', () => {
    expect(vitals(makePet(tok({ holders: undefined, holdersChange24h: 1.5 })))[3].value).toBe('+1.5% holders');
    expect(vitals(makePet(tok({ holders: undefined })))[3].value).toBe('—');
  });
});

describe('receipts', () => {
  const pet = makePet(tok());

  it('turns sources into short chips with numbers', () => {
    expect(receipts(['market', 'trades', 'holders', 'whales'], pet).map((r) => r.text)).toEqual([
      '24h +4.2%',
      'Vol 24h $8.4M',
      'Buys 51%',
      '1,021,312 holders',
      'Top 10 hold 32%',
    ]);
  });

  it('keeps the full source name for the tooltip', () => {
    expect(receipts(['candles'], pet)).toEqual([{ text: '30 daily candles', title: '30 daily candles' }]);
    expect(receipts(['fans'], pet)[0].title).toBe('Fan wall, Solana devnet');
  });

  it('shows SOL when it is known, and lists each source once', () => {
    expect(receipts(['sol', 'sol'], pet, -2.25).map((r) => r.text)).toEqual(['SOL −2.3%']);
    expect(receipts(['sol'], pet).map((r) => r.text)).toEqual(['SOL 24h']);
  });

  it('is empty for a reply with no sources', () => {
    expect(receipts([], pet)).toEqual([]);
  });

  it('says when nothing traded', () => {
    expect(receipts(['trades'], makePet(tok({ buys24h: 0, sells24h: 0 })))[0].text).toBe('No trades 24h');
  });
});
