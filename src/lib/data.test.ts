import { describe, expect, it } from 'vitest';
import { MOCK_HOT_EGGS, MOCK_TOKENS } from '../data/mock';
import { samplePet, uniqueTokens } from './data';

describe('samplePet', () => {
  it('falls back to the sample pet for a sample address', () => {
    const fb = samplePet(MOCK_TOKENS[2].address);
    expect(fb?.().token.address).toBe(MOCK_TOKENS[2].address);
  });

  it('covers the sample eggs too, so a hatched sample egg still opens', () => {
    expect(samplePet(MOCK_HOT_EGGS[0].address)?.().token.symbol).toBe(MOCK_HOT_EGGS[0].symbol);
  });

  it('has no fallback for a real or mistyped address, so the page shows an error instead of a made-up pet', () => {
    expect(samplePet('DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263')).toBeUndefined();
    expect(samplePet('NotARealMint111111111111111111111111111111')).toBeUndefined();
    expect(samplePet(undefined)).toBeUndefined();
  });
});

describe('uniqueTokens', () => {
  it('keeps one egg per token, the first (higher-ranked) pool', () => {
    const [a, b] = MOCK_HOT_EGGS;
    const second = { ...a, poolAddress: 'another-pool', volume24h: 1 };
    const out = uniqueTokens([a, b, second]);
    expect(out.map((t) => t.address)).toEqual([a.address, b.address]);
    expect(out[0]).toBe(a);
  });

  it('leaves a list without repeats alone', () => {
    expect(uniqueTokens(MOCK_HOT_EGGS)).toEqual(MOCK_HOT_EGGS);
  });
});
