import { describe, expect, it } from 'vitest';
import type { DailyCandle } from '../../lib/parse';
import { makePet, type TokenMarket } from '../engine';
import { buildHistory, DAY } from '../history';
import { EMPTY_WALL } from '../../actions/feed';
import { EMPTY_MEMORY, respond, suggestionsFor, type Memory } from './respond';

const NOW = Date.parse('2026-12-06T15:00:00Z');
const TODAY = Date.parse('2026-12-06T00:00:00Z') / 1000;

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Resp111111111111111111111111111111111111111',
  symbol: 'RESP',
  name: 'Responder',
  priceUsd: 1.1,
  change1h: 0.5,
  change24h: 5,
  volume24h: 200_000,
  liquidityUsd: 300_000,
  marketCapUsd: 600_000,
  buys24h: 600,
  sells24h: 400,
  holders: 4_200,
  holdersChange24h: 2,
  top10HolderPct: 22.5,
  ...over,
});

function candles(): DailyCandle[] {
  const closes = [1, 1, 1, 1.2, 0.9, 0.95, 1, 1.03, 1.06, 1.1];
  return closes.map((close, i) => ({
    t: TODAY - (closes.length - 1 - i) * DAY,
    open: i ? closes[i - 1] : close,
    high: close,
    low: close,
    close,
    volume: 100_000,
  }));
}

const ctx = (over: Partial<TokenMarket> = {}) => {
  const pet = makePet(tok(over));
  return { pet, history: buildHistory(pet, candles(), []), solChange24h: 2 };
};

/** Plays a conversation, carrying memory between turns. */
function talk(questions: string[], c = ctx()) {
  let memory: Memory = EMPTY_MEMORY;
  return questions.map((q) => {
    const r = respond(c, q, memory, NOW);
    memory = r.memory;
    return r;
  });
}

describe('respond', () => {
  it('answers the topic of a question, with its sources', () => {
    const r = respond(ctx(), "what's your price?", EMPTY_MEMORY, NOW);
    expect(r.intent).toBe('price');
    expect(r.text).toContain('$1.10 right now');
    expect(r.sources).toEqual(['market']);
    expect(r.memory).toEqual({ last: 'price', period: null });
  });

  it('talks about its fans from the fan wall, then suggests what to ask next', () => {
    const c = { ...ctx(), fans: { ...EMPTY_WALL(tok().address), cheers: 2, fans: 2 } };
    const r = respond(c, 'who cheered you?', EMPTY_MEMORY, NOW);
    expect(r.intent).toBe('fans');
    expect(r.text).toContain('2 fans gave me 2 cheers.');
    expect(r.sources).toEqual(['fans']);
    expect(r.suggestions).toContain('What would cheer you up?');
  });

  it('answers a question about a period from history', () => {
    const r = respond(ctx(), 'how was your week?', EMPTY_MEMORY, NOW);
    expect(r.intent).toBe('history');
    expect(r.text).toContain('This week: +10.0% overall.');
  });

  it('carries the topic into "and yesterday?"', () => {
    const [, b] = talk(['price?', 'and yesterday?']);
    expect(b.intent).toBe('price');
    expect(b.text).toContain('On Dec 5 I closed at $1.06');
  });

  it('explains after "why?"', () => {
    const [, b] = talk(['how are you?', 'why?']);
    expect(b.intent).toBe('why');
    expect(b.text).toContain('My mood comes from my numbers.');
  });

  it('goes one step further on "tell me more"', () => {
    const [, b] = talk(['best day?', 'tell me more']);
    expect(b.intent).toBe('worst');
    const [, d] = talk(['how many holders', 'more']);
    expect(d.intent).toBe('whales');
    const [, f] = talk(['what do you remember?', 'tell me more']);
    expect(f.intent).toBe('history');
    expect(f.text).toMatch(/This month: /);
  });

  it('answers two topics asked together', () => {
    const r = respond(ctx(), 'price and holders?', EMPTY_MEMORY, NOW);
    expect(r.text).toContain('$1.10 right now');
    expect(r.text).toContain('4,200 holders');
    expect(r.text.indexOf('$1.10')).toBeLessThan(r.text.indexOf('4,200'));
    expect(r.sources).toEqual(['market', 'holders']);
  });

  it('treats a named stat as a stat question', () => {
    expect(respond(ctx(), 'are you hungry?', EMPTY_MEMORY, NOW).text).toMatch(/Hunger is how well fed I am/);
  });

  it('refuses advice even when a stat is named', () => {
    expect(respond(ctx(), 'should I buy, is your health ok?', EMPTY_MEMORY, NOW).intent).toBe('advice');
  });

  it('reads a bare date as a history question', () => {
    expect(respond(ctx(), 'Dec 1?', EMPTY_MEMORY, NOW).text).toMatch(/On Dec 1 I felt sick/);
  });

  it('admits it did not understand, and keeps the last topic', () => {
    const [, b] = talk(['price?', 'qwzx plorb']);
    expect(b.intent).toBe('unknown');
    expect(b.text).toMatch(/I didn't get that/);
    expect(b.memory.last).toBe('price');
  });
});

describe('mood questions', () => {
  it('says what it would take to thrive', () => {
    const r = respond(ctx(), 'What would make you thrive?', EMPTY_MEMORY, NOW);
    expect(r.intent).toBe('moods');
    expect(r.text).toMatch(/price up more than \+13\.3% on the day \(now \+5\.0%\)/);
    expect(r.sources).toContain('rules');
  });

  it('names the other ways to get sick', () => {
    const r = respond(ctx(), 'what would make you sick?', EMPTY_MEMORY, NOW);
    expect(r.text).toMatch(/price down more than 30% on the day/);
    expect(r.text).toMatch(/or fewer than 30% of trades being buys/);
  });

  it('answers a mood question even when it names a stat', () => {
    expect(respond(ctx(), 'what would make you hungry?', EMPTY_MEMORY, NOW).intent).toBe('moods');
  });

  it('knows when it is already in that mood', () => {
    expect(respond(ctx({ liquidityUsd: 100 }), 'are you a ghost?', EMPTY_MEMORY, NOW).text).toMatch(/a ghost right now/);
  });

  it('gives the nearest moods either side when none is named', () => {
    const r = respond(ctx(), 'how far are your other moods?', EMPTY_MEMORY, NOW);
    expect(r.text).toMatch(/happy right now/);
    expect(r.text).toMatch(/To thrive/);
    expect(r.text).toMatch(/get hungry with/);
  });

  it('still sends "what would make you happy?" to cheering up', () => {
    expect(respond(ctx(), 'what would make you happy?', EMPTY_MEMORY, NOW).intent).toBe('cheer');
  });
});

describe('suggestionsFor', () => {
  it('suggests follow-ups for the topic', () => {
    expect(suggestionsFor('price', ctx())).toEqual(['And last week?', 'What was your best day?', 'What is your market cap?']);
  });

  it("falls back to the pet's state", () => {
    expect(suggestionsFor('greet', ctx({ volume24h: 500 }))[0]).toBe('Why do you feel like this?');
    expect(suggestionsFor('greet', ctx())[0]).toBe('How was your week?');
  });
});
