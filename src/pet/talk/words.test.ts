import { describe, expect, it } from 'vitest';
import { distance, matches, score, slack, words } from './words';

describe('words', () => {
  it('lowercases, drops apostrophes and splits on everything else', () => {
    expect(words("What's your PRICE today?!")).toEqual(['whats', 'your', 'price', 'today']);
    expect(words('top-10 holders, $BONK')).toEqual(['top', '10', 'holders', '$bonk']);
  });
});

describe('distance', () => {
  it('counts edits', () => {
    expect(distance('holders', 'holdrs')).toBe(1);
    expect(distance('liquidity', 'liquidty')).toBe(1);
    expect(distance('kitten', 'sitting')).toBe(3);
  });

  it('stops early past the limit', () => {
    expect(distance('a', 'abcdef', 2)).toBe(3);
    expect(distance('abcdef', 'uvwxyz', 1)).toBe(2);
  });
});

describe('matches', () => {
  it('forgives typos in longer words only', () => {
    expect(slack('vol')).toBe(0);
    expect(matches('holdrs', 'holders')).toBe(true);
    expect(matches('liquidty', 'liquidity')).toBe(true);
    expect(matches('buy', 'bye')).toBe(false);
  });

  it('treats a trailing * as a prefix', () => {
    expect(matches('evolving', 'evolv*')).toBe(true);
    expect(matches('revolve', 'evolv*')).toBe(false);
  });
});

describe('score', () => {
  it('adds a point per keyword and two per phrase', () => {
    expect(score('How many holders do you have?', ['holders', 'friends'])).toBe(1);
    expect(score('who are your top holders', ['top holders', 'holders'])).toBe(3);
    expect(score('nothing relevant', ['holders'])).toBe(0);
  });

  it('counts each word of the question once', () => {
    expect(score('holders?', ['holder', 'holders'])).toBe(1);
    expect(score('holders and more holders', ['holders'])).toBe(2);
  });
});
