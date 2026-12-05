import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { moodLine, petTitle, SHARE_CALL, SHARE_TAGS, shareText } from './text';
import { X_MAX_LENGTH, X_URL_LENGTH, xLength } from './xlength';

const token: TokenMarket = {
  address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  symbol: 'BONK',
  name: 'Bonk',
  priceUsd: 0.00002,
  change1h: 0,
  change24h: 20,
  volume24h: 500_000,
  liquidityUsd: 900_000,
  marketCapUsd: 20_000_000,
  buys24h: 70,
  sells24h: 30,
};

const pet = (t: Partial<TokenMarket> = {}, name = 'Mochi') => makePet({ ...token, ...t }, name);

describe('petTitle', () => {
  it('names the pet, its ticker and its species', () => {
    expect(petTitle(pet())).toBe('Mochi the $BONK Puppo');
  });

  it('keeps a token with odd whitespace on one line', () => {
    expect(petTitle(pet({ symbol: 'BO\nNK' }, ' Mo  chi '))).toBe('Mo chi the $BO NK Puppo');
  });

  it('never doubles the dollar sign', () => {
    expect(petTitle(pet({ symbol: '$WIF', name: 'dogwifhat' }))).toContain('$WIF Puppo');
  });
});

describe('moodLine', () => {
  it('cheers a thriving pet with its day', () => {
    expect(moodLine(pet())).toBe('🚀 Mochi the $BONK Puppo is THRIVING: +20.0% today and $500K traded.');
  });

  it('asks for food when nobody trades', () => {
    expect(moodLine(pet({ volume24h: 900, change24h: 0 }))).toContain('HUNGRY: only $900.00 traded today');
  });

  it('blames sellers or thin liquidity when sick', () => {
    expect(moodLine(pet({ buys24h: 10, sells24h: 40 }))).toContain('SICK: 40 sells vs 10 buys');
    expect(moodLine(pet({ liquidityUsd: 9_000 }))).toContain('SICK: liquidity is thin at $9K');
  });

  it('mourns a ghost', () => {
    expect(moodLine(pet({ liquidityUsd: 100 }))).toBe('👻 RIP Mochi the $BONK Puppo. The pool is gone.');
  });
});

describe('shareText', () => {
  it('adds the call to action, credit and tags when they fit', () => {
    const text = shareText(pet());
    expect(text.startsWith('🚀 Mochi')).toBe(true);
    expect(text).toContain(SHARE_CALL);
    expect(text).toContain('Data by @coingecko');
    expect(text.endsWith(SHARE_TAGS)).toBe(true);
  });

  it('leaves room for the link X adds', () => {
    for (const t of [{}, { liquidityUsd: 100 }, { volume24h: 900, change24h: 0 }, { buys24h: 1, sells24h: 9 }]) {
      expect(xLength(shareText(pet(t)))).toBeLessThanOrEqual(X_MAX_LENGTH - X_URL_LENGTH - 1);
    }
  });

  it('drops the extras before it shortens the headline', () => {
    const long = pet({ symbol: 'X'.repeat(120) });
    const text = shareText(long);
    expect(xLength(text)).toBeLessThanOrEqual(X_MAX_LENGTH - X_URL_LENGTH - 1);
    expect(text).not.toContain(SHARE_TAGS);
    expect(text).toContain('THRIVING');
  });

  it('shortens the headline only when nothing else fits', () => {
    const huge = pet({ symbol: '猫'.repeat(200) });
    const text = shareText(huge);
    expect(xLength(text)).toBeLessThanOrEqual(X_MAX_LENGTH - X_URL_LENGTH - 1);
    expect(text.endsWith('…')).toBe(true);
  });

  it('can use the whole budget when there is no link', () => {
    const text = shareText(pet({ symbol: 'X'.repeat(120) }), false);
    expect(xLength(text)).toBeLessThanOrEqual(X_MAX_LENGTH);
    expect(text).toContain(SHARE_CALL);
  });
});
