import { describe, expect, it } from 'vitest';
import { buildMetadata } from '../../../src/nft/metadata';
import { makePet } from '../../../src/pet/engine';
import { BadPetError, summarize } from './summary';

const ORIGIN = 'https://playpetto.xyz';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

// The live answer for BONK, recorded from https://playpetto.xyz/api/pet/<mint>.
const LIVE = {
  name: 'Ember the Puppo',
  symbol: 'PETTO',
  description:
    'Ember is a living pet for $BONK (Bonk) on Solana. Right now it is happy: liquidity $1.3M, 24h volume $320K, +0.2% today. Its mood, stats and look follow the token live. Data by CoinGecko API.',
  image: `${ORIGIN}/api/pet/${BONK}/image.svg`,
  external_url: `${ORIGIN}/pet/${BONK}`,
  attributes: [
    { trait_type: 'Species', value: 'Puppo' },
    { trait_type: 'Rarity', value: 'Common' },
    { trait_type: 'Stage', value: 'Legend' },
    { trait_type: 'Mood', value: 'HAPPY' },
    { trait_type: 'Health', value: 100, display_type: 'number', max_value: 100 },
    { trait_type: 'Hunger', value: 83, display_type: 'number', max_value: 100 },
    { trait_type: 'Happiness', value: 50, display_type: 'number', max_value: 100 },
    { trait_type: 'Family', value: 100, display_type: 'number', max_value: 100 },
    { trait_type: 'Energy', value: 51, display_type: 'number', max_value: 100 },
    { trait_type: 'Traits', value: 'Crowd Pleaser, Whale Magnet, Big Family' },
    { trait_type: 'Accessory', value: 'Gold crown' },
    { trait_type: 'Token', value: '$BONK' },
    { trait_type: 'Token mint', value: BONK },
  ],
};

describe('summarize', () => {
  it('reads the live answer', () => {
    expect(summarize(LIVE, ORIGIN)).toEqual({
      mint: BONK,
      name: 'Ember',
      species: 'puppo',
      stage: 'Legend',
      mood: 'happy',
      stats: { health: 100, hunger: 83, mood: 50, family: 100, energy: 51 },
      traits: ['Crowd Pleaser', 'Whale Magnet', 'Big Family'],
      accessory: 'crown',
      symbol: 'BONK',
      tokenName: 'Bonk',
      liquidity: '$1.3M',
      volume24h: '$320K',
      change24h: '+0.2%',
      profileUrl: `${ORIGIN}/pet/${BONK}`,
    });
  });

  it('round-trips whatever the server builds, for every mood', () => {
    const base = { address: BONK, symbol: 'BONK', name: 'Bonk', priceUsd: 1, change1h: 0, volume24h: 5e5, marketCapUsd: 1e8, buys24h: 300, sells24h: 200 };
    for (const t of [
      { ...base, change24h: 30, liquidityUsd: 2e6 },
      { ...base, change24h: -40, liquidityUsd: 2e6, sells24h: 900 },
      { ...base, change24h: 0, liquidityUsd: 0, volume24h: 0 },
    ]) {
      const pet = makePet(t);
      const s = summarize(buildMetadata(pet, ORIGIN), ORIGIN);
      expect(s).toMatchObject({ mint: BONK, name: pet.name, species: pet.species, mood: pet.mood, stage: pet.stage, accessory: pet.accessory, symbol: 'BONK' });
      expect(s.stats).toEqual(Object.fromEntries(Object.entries(pet.stats).map(([k, v]) => [k, Math.round(v)])));
    }
  });

  it('keeps the profile link on the Petto site whatever the answer says', () => {
    const s = summarize({ ...LIVE, external_url: 'https://evil.example/phish' }, 'http://localhost:5173/');
    expect(s.profileUrl).toBe(`http://localhost:5173/pet/${BONK}`);
  });

  it('clamps stats and drops a missing accessory or traits', () => {
    const attributes = LIVE.attributes.map((a) =>
      a.trait_type === 'Health' ? { ...a, value: 250 } : a.trait_type === 'Accessory' || a.trait_type === 'Traits' ? { ...a, value: 'None' } : a,
    );
    const s = summarize({ ...LIVE, attributes }, ORIGIN);
    expect(s.stats.health).toBe(100);
    expect(s.accessory).toBeNull();
    expect(s.traits).toEqual([]);
  });

  it('copes with a description it does not recognise', () => {
    const s = summarize({ ...LIVE, description: 'Something else.' }, ORIGIN);
    expect(s.name).toBe('Ember');
    expect(s.tokenName).toBe('BONK');
    expect(s.change24h).toBeUndefined();
  });

  it('refuses answers that are not pets', () => {
    expect(() => summarize(null, ORIGIN)).toThrow(BadPetError);
    expect(() => summarize({ error: 'No market data for this token on CoinGecko' }, ORIGIN)).toThrow(BadPetError);
    const swap = (trait: string, value: unknown) => ({ ...LIVE, attributes: LIVE.attributes.map((a) => (a.trait_type === trait ? { ...a, value } : a)) });
    expect(() => summarize(swap('Species', 'Dragon'), ORIGIN)).toThrow('Unknown species');
    expect(() => summarize(swap('Mood', 'sleepy'), ORIGIN)).toThrow('Unknown mood');
    expect(() => summarize(swap('Token mint', 'nope'), ORIGIN)).toThrow('No token mint');
  });
});
