import { describe, expect, it } from 'vitest';
import { reply } from './chat';
import { makePet, type TokenMarket } from './engine';

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Chat111111111111111111111111111111111111111',
  symbol: 'CHAT',
  name: 'Chatty',
  priceUsd: 0.01,
  change1h: 1,
  change24h: 5,
  volume24h: 200_000,
  liquidityUsd: 300_000,
  marketCapUsd: 600_000,
  buys24h: 600,
  sells24h: 400,
  holders: 4200,
  holdersChange24h: 2,
  poolCreatedAt: new Date(Date.now() - 20 * 24 * 36e5).toISOString(),
  ...over,
});

describe('pet chat', () => {
  it('explains a sell-off with the real trade counts', () => {
    const pet = makePet(tok({ buys24h: 100, sells24h: 900 }));
    expect(pet.mood).toBe('sick');
    const r = reply(pet, 'why are you sad?');
    expect(r).toContain('900');
    expect(r).toContain('100');
  });

  it('mentions liquidity for a critical pet', () => {
    const r = reply(makePet(tok({ liquidityUsd: 2_000 })), 'are you ok?');
    expect(r).toMatch(/liquidity/i);
    expect(r).toContain('$2K');
  });

  it('answers holder questions from data', () => {
    expect(reply(makePet(tok()), 'how many holders?')).toContain('4,200');
  });

  it('gives the next evolution threshold', () => {
    expect(reply(makePet(tok({ marketCapUsd: 400_000 })), 'when do you evolve?')).toContain('$1.0M');
  });

  it('talks about whale concentration when it knows it', () => {
    expect(reply(makePet(tok({ top10HolderPct: 40.55 })), 'any whales?')).toContain('40.5%');
  });

  it('refuses to give financial advice', () => {
    expect(reply(makePet(tok()), 'should I buy?')).toMatch(/not a financial advisor/i);
  });

  it('falls back to suggestions for unknown questions', () => {
    expect(reply(makePet(tok()), 'tell me a joke')).toMatch(/ask me/i);
  });
});
