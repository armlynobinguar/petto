import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { parseHolders, parseToken, type Envelope, type Resource, type TokenAttrs, type TokenInfoResponse } from '../lib/parse';
import token from '../lib/__fixtures__/token.json';
import info from '../lib/__fixtures__/token_info.json';
import { buildMetadata, MAX_ONCHAIN_NAME, MetadataError, onchainName, petUrls, ticker } from './metadata';

const ORIGIN = 'https://playpetto.xyz';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

// Pool ages depend on "now"; pin it to when the fixtures were recorded.
beforeAll(() => vi.useFakeTimers({ now: new Date('2026-12-03T12:00:00Z'), toFake: ['Date'] }));
afterAll(() => vi.useRealTimers());

function bonkPet() {
  const t = parseToken(token as unknown as Envelope<Resource<TokenAttrs>>);
  const h = parseHolders(info as unknown as TokenInfoResponse);
  return makePet({ ...t, holders: h.count, top10HolderPct: h.top10Pct });
}

const attr = (m: ReturnType<typeof buildMetadata>, k: string) => m.attributes.find((a) => a.trait_type === k)?.value;

describe('buildMetadata (BONK fixture)', () => {
  const pet = bonkPet();
  const m = buildMetadata(pet, ORIGIN);

  it('has a stable Metaplex shape', () => {
    expect(Object.keys(m)).toEqual(['name', 'symbol', 'description', 'image', 'external_url', 'attributes', 'properties', 'collection']);
    expect(m.attributes.map((a) => a.trait_type)).toEqual([
      'Species',
      'Rarity',
      'Stage',
      'Mood',
      'Health',
      'Hunger',
      'Happiness',
      'Family',
      'Energy',
      'Traits',
      'Accessory',
      'Token',
      'Token mint',
    ]);
    expect(m.symbol).toBe('PETTO');
    expect(m.collection).toEqual({ name: 'Petto', family: 'Petto' });
  });

  it('points the image and link at the live endpoints', () => {
    expect(m.image).toBe(`${ORIGIN}/api/pet/${BONK}/image.svg`);
    expect(m.external_url).toBe(`${ORIGIN}/pet/${BONK}`);
    expect(m.properties).toEqual({ category: 'image', files: [{ uri: m.image, type: 'image/svg+xml' }] });
  });

  it('takes species, stage and mood from the pet engine', () => {
    expect(attr(m, 'Species')).toBe('Puppo'); // "bonk" is a dog word
    expect(attr(m, 'Rarity')).toBe('Common');
    expect(attr(m, 'Stage')).toBe(pet.stage);
    expect(attr(m, 'Stage')).toBe('Legend'); // BONK's market cap is far above $10M
    expect(attr(m, 'Accessory')).toBe('Gold crown');
    expect(attr(m, 'Mood')).toBe(pet.mood.toUpperCase());
    expect(attr(m, 'Token')).toBe('$BONK');
    expect(attr(m, 'Token mint')).toBe(BONK);
    expect(m.name).toBe(`${pet.name} the Puppo`);
  });

  it('rounds stats to whole numbers out of 100', () => {
    for (const k of ['Health', 'Hunger', 'Happiness', 'Family', 'Energy']) {
      const a = m.attributes.find((x) => x.trait_type === k)!;
      expect(Number.isInteger(a.value)).toBe(true);
      expect(a.value).toBeGreaterThanOrEqual(0);
      expect(a.value).toBeLessThanOrEqual(100);
      expect(a).toMatchObject({ display_type: 'number', max_value: 100 });
    }
    expect(attr(m, 'Health')).toBe(Math.round(pet.stats.health));
  });

  it('credits CoinGecko in the description', () => {
    expect(m.description).toContain('$BONK');
    expect(m.description).toContain('Data by CoinGecko API');
  });

  it('is plain JSON', () => {
    expect(JSON.parse(JSON.stringify(m))).toEqual(m);
  });
});

describe('buildMetadata as the token changes', () => {
  const base: TokenMarket = {
    address: BONK,
    symbol: 'WOOF',
    name: 'Woof',
    priceUsd: 1,
    change1h: 0,
    change24h: 0,
    volume24h: 500_000,
    liquidityUsd: 800_000,
    marketCapUsd: 2_000_000,
    buys24h: 60,
    sells24h: 40,
  };

  it('turns into a ghost when liquidity disappears', () => {
    expect(attr(buildMetadata(makePet(base), ORIGIN), 'Mood')).not.toBe('GHOST');
    expect(attr(buildMetadata(makePet({ ...base, liquidityUsd: 100 }), ORIGIN), 'Mood')).toBe('GHOST');
  });

  it('evolves with market cap', () => {
    expect(attr(buildMetadata(makePet({ ...base, marketCapUsd: 50_000 }), ORIGIN), 'Stage')).toBe('Baby');
    expect(attr(buildMetadata(makePet({ ...base, marketCapUsd: 20_000_000 }), ORIGIN), 'Stage')).toBe('Legend');
  });

  it('says None when there are no traits or accessory', () => {
    const m = buildMetadata(makePet(base), ORIGIN);
    expect(attr(m, 'Traits')).toBe('None');
    expect(attr(m, 'Accessory')).toBe('None');
  });
});

describe('errors', () => {
  const pet = bonkPet();

  it('rejects a pet whose address is not a mint', () => {
    expect(() => buildMetadata({ ...pet, token: { ...pet.token, address: 'not-a-mint' } }, ORIGIN)).toThrow(MetadataError);
  });

  it.each(['', 'petto.app', 'javascript:alert(1)', 'ftp://petto.app'])('rejects origin %j', (origin) => {
    expect(() => buildMetadata(pet, origin)).toThrow(MetadataError);
  });

  it('drops any path from the origin', () => {
    expect(petUrls('https://petto.app/some/page?x=1', BONK).metadata).toBe(`https://petto.app/api/pet/${BONK}`);
  });
});

describe('ticker', () => {
  it('adds exactly one dollar sign', () => {
    expect(ticker('BONK')).toBe('$BONK');
    expect(ticker('$WIF')).toBe('$WIF');
  });
});

describe('onchainName', () => {
  it('keeps the pet name and ticker', () => {
    expect(onchainName(bonkPet())).toMatch(/^\w+ \(\$BONK\)$/);
  });

  it('stays within 32 ASCII bytes for odd tickers', () => {
    const pet = { ...bonkPet(), name: 'Pudding' };
    const n = onchainName({ ...pet, token: { ...pet.token, symbol: '🐶SUPERLONGTICKERNAME🚀' } });
    expect(new TextEncoder().encode(n).length).toBeLessThanOrEqual(MAX_ONCHAIN_NAME);
    expect(n).toBe('Pudding ($SUPERLONGT)');
  });

  it('falls back when the ticker has no usable characters', () => {
    const pet = bonkPet();
    expect(onchainName({ ...pet, token: { ...pet.token, symbol: '🐶🚀' } })).toMatch(/\(\$TOKEN\)$/);
  });
});
