import { describe, expect, it } from 'vitest';
import { classify, firstMention, statIn } from './intents';

const top = (q: string) => classify(q)[0]?.id;

describe('classify', () => {
  it.each([
    ['should I buy you?', 'advice'],
    ['will you moon?', 'advice'],
    ['why is your health so low?', 'stat'],
    ['any whales holding you?', 'whales'],
    ['who are your top holders', 'whales'],
    ['who is selling?', 'trades'],
    ['how many holders do you have', 'holders'],
    ['how many holdrs', 'holders'],
    ['what was your best day', 'best'],
    ['when was your all time high', 'best'],
    ['biggest drop this month?', 'worst'],
    ['how long is your streak', 'streak'],
    ['when do you evolve?', 'evolve'],
    ["what's your price", 'price'],
    ['what is your market cap', 'size'],
    ['how deep is your liquidty', 'liquidity'],
    ['how much volume today', 'volume'],
    ['what would make you happy?', 'cheer'],
    ['what would cheer you up?', 'cheer'],
    ['who cheered you?', 'fans'],
    ['do you have any fans', 'fans'],
    ['how much did people tip you', 'fans'],
    ['how many cheers today?', 'fans'],
    ['did anyone use your blink', 'fans'],
    ['how is your season going?', 'season'],
    ["what's your rank on the leaderboard", 'season'],
    ['how many points do you have', 'season'],
    ['what is your season score', 'season'],
    ['how are you feeling?', 'feeling'],
    ['are you ok', 'feeling'],
    ['how old are you', 'age'],
    ['what does diamond paws mean', 'traits'],
    ["how's the weather", 'weather'],
    ['what do you remember', 'memories'],
    ['how was your week', 'history'],
    ['who are you', 'identity'],
    ['gm', 'greet'],
    ['thank you!', 'thanks'],
    ['bye bye', 'bye'],
    ['what can you do', 'help'],
    ['tell me more', 'more'],
    ['why?', 'why'],
  ])('%s -> %s', (q, id) => expect(top(q)).toBe(id));

  it('finds nothing in gibberish', () => {
    expect(classify('qwzx plorb')).toEqual([]);
  });
});

describe('statIn', () => {
  it('names the stat a question is about', () => {
    expect(statIn('why is your health low')).toBe('health');
    expect(statIn('are you hungry')).toBe('hunger');
    expect(statIn('what is energy')).toBe('energy');
    expect(statIn('explain the family stat')).toBe('family');
    expect(statIn('what does the mood bar mean')).toBe('mood');
    expect(statIn('how is your family')).toBeNull();
  });
});

describe('firstMention', () => {
  it('finds where a topic first comes up', () => {
    expect(firstMention('price and holders?', 'price')).toBe(0);
    expect(firstMention('price and holders?', 'holders')).toBe(2);
    expect(firstMention('price and holders?', 'whales')).toBe(Infinity);
  });
});
