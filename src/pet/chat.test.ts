import { describe, expect, it } from 'vitest';
import { chat, reply } from './chat';
import { buildHistory } from './history';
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

describe('chat with a memory', () => {
  const day = 86_400;
  const today = Math.floor(Date.now() / 1000 / day) * day;
  const pet = makePet(tok({ priceUsd: 1.1 }));
  const closes = [1, 1.2, 0.9, 1, 1.1];
  const history = buildHistory(
    pet,
    closes.map((close, i) => ({ t: today - (closes.length - 1 - i) * day, open: i ? closes[i - 1] : close, high: close, low: close, close, volume: 100_000 })),
    [],
  );

  it('answers about past days and remembers the topic', () => {
    const a = chat(pet, 'what was your best day?', { history });
    expect(a.text).toContain('+20.0%');
    expect(a.sources).toEqual(['candles']);
    const b = chat(pet, 'and your worst?', { history, memory: a.memory });
    expect(b.text).toContain('−25.0%');
  });

  it('says where each answer came from', () => {
    expect(chat(pet, 'any whales?', { history }).sources).toEqual(['whales']);
    expect(chat(pet, 'how is the weather', { history, solChange24h: -10 }).text).toContain('Stormy today');
  });

  it('suggests what to ask next', () => {
    expect(chat(pet, 'price?', { history }).suggestions).toContain('And last week?');
  });
});
