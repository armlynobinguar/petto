import { describe, expect, it } from 'vitest';
import type { DailyCandle } from '../../lib/parse';
import { makePet, type TokenMarket } from '../engine';
import { buildHistory, DAY } from '../history';
import * as A from './answers';
import { EMPTY_WALL, type FanWall } from '../../actions/feed';

const TODAY = Date.parse('2026-12-06T00:00:00Z') / 1000;

const tok = (over: Partial<TokenMarket> = {}): TokenMarket => ({
  address: 'Talk111111111111111111111111111111111111111',
  symbol: 'TALK',
  name: 'Talky',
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
  poolCreatedAt: '2026-10-01T00:00:00Z',
  ...over,
});

/** Ten days ending today: flat, a +20% day, a −25% day, then a slow climb to $1.10. */
function candles(): DailyCandle[] {
  const closes = [1, 1, 1, 1.2, 0.9, 0.95, 1, 1.03, 1.06, 1.1];
  return closes.map((close, i) => ({
    t: TODAY - (closes.length - 1 - i) * DAY,
    open: i ? closes[i - 1] : close,
    high: close,
    low: close,
    close,
    volume: 100_000 + i * 10_000,
  }));
}

const ctx = (over: Partial<TokenMarket> = {}) => {
  const pet = makePet(tok(over));
  return {
    pet,
    history: buildHistory(pet, candles(), [
      { t: TODAY - 9 * DAY, holders: 4_000 },
      { t: TODAY, holders: 4_200 },
    ]),
    solChange24h: -3,
  };
};

describe('feeling and why', () => {
  it('blames a sell-off on the real counts', () => {
    const c = ctx({ buys24h: 100, sells24h: 900 });
    expect(c.pet.mood).toBe('sick');
    const a = A.feeling(c);
    expect(a.text).toMatch(/^I'm not well\. Only 10% of today's trades were buys \(100 buys, 900 sells\)\./);
    expect(a.sources).toEqual(['market', 'trades', 'candles']);
  });

  it('mentions a streak of three or more days', () => {
    expect(A.feeling(ctx()).text).toContain("That's 5 up days in a row.");
  });

  it('explains the mood rules', () => {
    const a = A.why(ctx({ liquidityUsd: 5_000 }));
    expect(a.text).toContain('my liquidity is thin ($5K');
    expect(a.sources).toContain('rules');
  });

  it('lists what would cheer a hungry pet up', () => {
    const c = ctx({ volume24h: 500 });
    expect(c.pet.mood).toBe('hungry');
    expect(A.cheer(c).text).toMatch(/more than \$2K of volume a day \(now \$500\.00\)/);
  });

  it('tells a happy pet what it takes to thrive', () => {
    expect(A.cheer(ctx()).text).toMatch(/^I'm happy already\. To thrive I'd need price up more than \+13\.3%/);
  });
});

describe('stats', () => {
  it('explains one stat with its number', () => {
    expect(A.stat(ctx(), 'health').text).toMatch(/^Health is my liquidity: \$300K in my pools gives 83\/100/);
    expect(A.stat(ctx(), 'energy').sources).toEqual(['trades', 'rules']);
  });

  it('lists all five without a stat', () => {
    expect(A.stat(ctx(), null).text).toMatch(/^My vitals: health 83, hunger \d+, mood 58, family 60, energy 60\./);
  });
});

describe('numbers now and in the past', () => {
  it('gives the price now', () => {
    expect(A.price(ctx(), null).text).toBe("I'm $1.10 right now: +0.5% in the last hour, +5.0% in 24 hours.");
  });

  it('gives the price over a period and on a day', () => {
    expect(A.price(ctx(), { kind: 'days', days: 7 }).text).toBe('This week I went from $1.00 to $1.10, +10.0%.');
    expect(A.price(ctx(), { kind: 'date', t: TODAY - 6 * DAY }).text).toBe('On Nov 30 I closed at $1.20, +20.0% on the day.');
  });

  it('falls back to now for a day outside the memory', () => {
    expect(A.price(ctx(), { kind: 'date', t: TODAY - 60 * DAY }).text).toMatch(/^I'm \$1\.10 right now/);
  });

  it('compares volume with the monthly average', () => {
    expect(A.volume(ctx(), null).text).toBe('$200K traded in the last 24 hours. My daily average this month is $145K, so today is a feast.');
    expect(A.volume(ctx(), { kind: 'yesterday' }).text).toBe('$180K traded on Dec 5, against $145K on an average day.');
  });

  it('gives holders now, this week and this month', () => {
    expect(A.holders(ctx(), null).text).toBe('I have 4,200 holders, +2.0% today, +5.0% this week, +5.0% this month.');
    expect(A.holders(ctx(), null).sources).toEqual(['holders', 'holder-chart']);
  });

  it('reads trades, whales, size and liquidity', () => {
    expect(A.trades(ctx()).text).toMatch(/400 sells and 600 buys, so 40% of trades were sells\. More people are arriving/);
    expect(A.whales(ctx()).text).toMatch(/22\.5% of me\. Nicely spread out/);
    expect(A.size(ctx()).text).toBe('My market cap is $600K, which makes me a Teen. I become a Adult at $1.0M.');
    expect(A.liquidity(ctx({ liquidityUsd: 5_000 })).text).toMatch(/It is thin/);
  });
});

describe('memories', () => {
  it('remembers the best and worst days', () => {
    expect(A.best(ctx()).text).toBe('My best day this month was Nov 30: +20.0%. My highest close was $1.20 on Nov 30.');
    expect(A.worst(ctx()).text).toBe('My worst day this month was Dec 1: −25.0%. My lowest close was $0.90 on Dec 1.');
  });

  it('describes a week and a single day', () => {
    const week = A.period(ctx(), { kind: 'days', days: 7 }).text;
    expect(week).toMatch(/^This week: \+10\.0% overall\. I was /);
    expect(week).toContain('Best day Nov 30 (+20.0%).');
    expect(A.period(ctx(), { kind: 'date', t: TODAY - 5 * DAY }).text).toMatch(/^On Dec 1 I felt sick: −25\.0%, closing at \$0\.90/);
  });

  it('admits when a day is out of reach', () => {
    expect(A.period(ctx(), { kind: 'date', t: TODAY - 90 * DAY }).text).toBe("I don't remember Mon, Sep 7: my memory only goes back 10 days.");
  });

  it('lists its biggest memories', () => {
    expect(A.memories(ctx()).text).toMatch(/^What I remember most: /);
  });

  it('says so when there is no history', () => {
    const c = { pet: makePet(tok()), history: null };
    expect(A.best(c).text).toMatch(/can't remember that far back/);
    expect(A.period(c, { kind: 'days', days: 7 }).text).toMatch(/can't remember/);
  });
});

describe('the rest', () => {
  it('evolves toward the next market-cap stage', () => {
    expect(A.evolve(ctx()).text).toMatch(/^I'm a Teen\. I evolve into a Adult when my market cap reaches \$1\.0M \(now \$600K, 60% of the way\)\./);
  });

  it('explains a trait asked by name', () => {
    expect(A.traits(ctx({ top10HolderPct: 40 }), 'what is whale magnet?').text).toBe('Whale Magnet means my top 10 holders own 30% or more of me. I have it!');
  });

  it('reports the weather from SOL', () => {
    expect(A.weather(ctx()).text).toMatch(/^Rainy today: SOL is −3\.0%/);
  });

  it('refuses advice but still shares the facts', () => {
    expect(A.advice(ctx()).text).toMatch(/^I'm a pet, not a financial advisor!.+\+5\.0% today, \$300K in my pool\.$/);
  });

  it('introduces itself', () => {
    expect(A.identity(ctx()).text).toMatch(/^I'm \w+, a Teen \w+ made from \$TALK\./);
  });
});

describe('fans', () => {
  const FAN = '9GrCrNLyFHMYXWjhHHh637Hf5EsZ2wxiZuRddFpyG6Js';
  const wall = (over: Partial<FanWall> = {}): FanWall => ({ ...EMPTY_WALL(tok().address), ...over });
  const with_ = (w: FanWall | null, over: Partial<TokenMarket> = {}): A.TalkContext => ({ pet: makePet(tok(over), 'Talky'), history: null, fans: w });

  it('says where the fan wall is when it is not loaded', () => {
    expect(A.fans(with_(null)).text).toMatch(/can't see my fan wall/);
    expect(A.fans(with_(null)).sources).toEqual([]);
  });

  it('asks to be cheered when nobody has yet', () => {
    const a = A.fans(with_(wall()));
    expect(a.text).toMatch(/^No fans yet!/);
    expect(a.sources).toEqual(['fans']);
  });

  it('counts cheers, tips, collects, today and the biggest tipper', () => {
    const a = A.fans(
      with_(wall({ cheers: 3, tips: 2, collects: 1, tippedLamports: 60_000_000, fans: 4, today: 2, topTipper: { fan: FAN, lamports: 50_000_000 } })),
    );
    expect(a.text).toBe(
      '4 fans gave me 3 cheers, 2 tips worth 0.06 SOL, one collected me as an NFT. 2 of those today! My biggest tipper is 9GrC…G6Js with 0.05 SOL. Every one is a real devnet transaction, and I love them all.',
    );
  });

  it('keeps it short and singular for one fan', () => {
    expect(A.fans(with_(wall({ cheers: 1, fans: 1, today: 1 }))).text).toBe(
      '1 fan gave me 1 cheer. All of it today! Every one is a real devnet transaction, and I love them all.',
    );
  });

  it('talks about flowers when it is a ghost', () => {
    expect(A.fans(with_(wall({ cheers: 2, fans: 2 }), { liquidityUsd: 100 })).text).toBe('2 fans left me 2 flowers.');
    expect(A.fans(with_(wall(), { liquidityUsd: 100 })).text).toMatch(/flower/);
  });
});

describe('season', () => {
  const NOW = Date.parse('2026-12-06T12:00:00Z');

  it('adds up its season from the days it remembers, and asks for a cheer to get ranked', () => {
    const a = A.season(ctx(), NOW);
    expect(a.text).toBe(
      'Season 1 (Dec 2026), 26 days left: I have 144 points: good days +100 (5 days happy, 1 day sick), glow-up +44 (+22.2% this season). I am not on the board yet: one cheer from my fan wall puts me there.',
    );
    expect(a.sources).toEqual(['candles', 'rules']);
  });

  it('counts this season’s fans when it is off the board', () => {
    const fans = { ...EMPTY_WALL(tok().address), season: { cheers: 2, tips: 1, collects: 0 } };
    const a = A.season({ ...ctx(), fans }, NOW);
    expect(a.text).toMatch(/I have 189 points: .*fans \+45 \(2 cheers, 1 tip\)\. I am not on the board/);
    expect(a.sources).toEqual(['candles', 'fans', 'rules']);
  });

  it('says the board’s own numbers and rank when it is on the board', () => {
    const parts = [{ id: 'days' as const, label: 'Good days', points: 120, detail: '6 days happy' }];
    const a = A.season({ ...ctx(), seasonEntry: { rank: 4, points: 120, parts } }, NOW);
    expect(a.text).toBe("Season 1 (Dec 2026), 26 days left: I have 120 points: good days +120 (6 days happy). I'm #4 on the board.");
  });

  it('wears the crown at number one', () => {
    const entry = { rank: 1, points: 10, parts: [] };
    expect(A.season({ ...ctx(), seasonEntry: entry }, NOW).text).toMatch(/I have 10 points\. I'm number one on the board!/);
  });

  it('waits for its memory before counting', () => {
    expect(A.season({ ...ctx(), history: null }, NOW).text).toBe(
      "Season 1 (Dec 2026), 26 days left. I can't remember this month yet, so I can't add up my points. Ask me again in a moment!",
    );
  });
});
