import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../engine';
import { inVoice, interjection } from './voice';

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Voice11111111111111111111111111111111111111',
  symbol: 'DOGE',
  name: 'Dog',
  priceUsd: 1,
  change1h: 0,
  change24h: 3,
  volume24h: 500_000,
  liquidityUsd: 800_000,
  marketCapUsd: 2_000_000,
  buys24h: 600,
  sells24h: 400,
  ...over,
});

const lines = Array.from({ length: 30 }, (_, i) => `Line number ${i}`);

describe('interjection', () => {
  it('opens about a third of replies, the same way every time', () => {
    const pet = makePet(tok());
    const used = lines.map((l) => interjection(pet, l));
    const n = used.filter(Boolean).length;
    expect(n).toBeGreaterThan(3);
    expect(n).toBeLessThan(20);
    expect(lines.map((l) => interjection(pet, l))).toEqual(used);
  });

  it('sounds like the species', () => {
    const pet = makePet(tok());
    expect(pet.species).toBe('puppo');
    const sounds = new Set(lines.map((l) => interjection(pet, l)).filter(Boolean));
    for (const s of sounds) expect(['Woof!', '*wags tail*', 'Bork!']).toContain(s);
  });

  it('drops the bouncy sounds when the pet is unwell', () => {
    const pet = makePet(tok({ change24h: -40 }));
    expect(pet.mood).toBe('sick');
    for (const s of lines.map((l) => interjection(pet, l)).filter(Boolean)) expect(['*whimpers*', '*ears droop*']).toContain(s);
  });
});

describe('inVoice', () => {
  it('keeps the reply and only ever adds in front', () => {
    const pet = makePet(tok());
    for (const l of lines) expect(inVoice(pet, l).endsWith(l)).toBe(true);
  });
});
