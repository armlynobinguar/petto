import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { actionUrl, describePet, petActions, thanked, thanksLine, unavailable } from './describe';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const token: TokenMarket = {
  address: BONK,
  symbol: 'BONK',
  name: 'Bonk',
  priceUsd: 0.00002,
  change1h: 0,
  change24h: 20,
  volume24h: 500_000,
  liquidityUsd: 900_000,
  marketCapUsd: 20_000_000,
  buys24h: 70,
  sells24h: 30,
};
const pet = (t: Partial<TokenMarket> = {}) => makePet({ ...token, ...t }, 'Mochi');
const ORIGIN = 'https://playpetto.xyz';

describe('actionUrl', () => {
  it('points at the pet action with the chosen button', () => {
    expect(actionUrl(ORIGIN, BONK)).toBe(`${ORIGIN}/api/actions/pet/${BONK}`);
    expect(actionUrl(`${ORIGIN}/some/page`, BONK, { do: 'tip', amount: '0.05' })).toBe(`${ORIGIN}/api/actions/pet/${BONK}?do=tip&amount=0.05`);
  });
});

describe('describePet', () => {
  it('shows the live card, the mood and the numbers behind it', () => {
    const a = describePet(pet(), ORIGIN);
    expect(a.type).toBe('action');
    expect(a.icon).toBe(`${ORIGIN}/api/share/${BONK}/card.png`);
    expect(a.title).toBe('Mochi the $BONK Puppo is THRIVING');
    expect(a.description).toContain('+20.0% today');
    expect(a.description).toContain('devnet');
    expect(a.description).toContain('Data by CoinGecko API');
    expect(a.disabled).toBeUndefined();
  });

  it('offers a cheer, three tips, a custom tip and a collect', () => {
    const labels = petActions(pet(), ORIGIN).map((l) => l.label);
    expect(labels).toEqual(['Cheer (free)', 'Tip 0.01 SOL', 'Tip 0.05 SOL', 'Tip 0.1 SOL', 'Tip', 'Collect as NFT']);
  });

  it('keeps the custom tip placeholder unencoded, with limits', () => {
    const custom = petActions(pet(), ORIGIN).find((l) => l.parameters);
    expect(custom?.href).toBe(`${ORIGIN}/api/actions/pet/${BONK}?do=tip&amount={amount}`);
    expect(custom?.parameters?.[0]).toMatchObject({ name: 'amount', type: 'number', required: true, min: 0.001, max: 5 });
  });

  it('lets a ghost take flowers and keepsakes, but no tips', () => {
    const ghost = pet({ liquidityUsd: 100 });
    expect(ghost.mood).toBe('ghost');
    const a = describePet(ghost, ORIGIN);
    expect(a.label).toBe('Leave a flower');
    expect(a.links?.actions.map((l) => l.label)).toEqual(['Leave a flower', 'Keep it as an NFT']);
    expect(a.links?.actions.some((l) => l.href.includes('do=tip'))).toBe(false);
  });
});

describe('unavailable', () => {
  it('turns the buttons off and says why', () => {
    const a = unavailable(ORIGIN, 'No market data for this token on CoinGecko');
    expect(a.disabled).toBe(true);
    expect(a.error?.message).toBe('No market data for this token on CoinGecko');
    expect(a.icon).toBe(`${ORIGIN}/og.png`);
  });
});

describe('thanked', () => {
  it('thanks the fan for each kind of action, in the pet voice', () => {
    expect(thanksLine(pet(), 'cheer')).toMatch(/Thanks for cheering/);
    expect(thanksLine(pet(), 'tip', 50_000_000)).toMatch(/0\.05 SOL\? For me\?/);
    expect(thanksLine(pet(), 'collect')).toMatch(/change as \$BONK changes/);
  });

  it('is quieter for a ghost', () => {
    const ghost = pet({ liquidityUsd: 100 });
    expect(thanksLine(ghost, 'cheer')).toBe('A flower for Mochi. It would have liked that.');
    expect(thanksLine(ghost, 'collect')).toBe('Mochi will live on in your wallet.');
  });

  it('is a completed card that points at the fan wall', () => {
    const a = thanked(pet(), ORIGIN, 'tip', 10_000_000);
    expect(a.type).toBe('completed');
    expect(a.title).toBe('Mochi says thanks');
    expect(a.description).toContain(`${ORIGIN}/pet/${BONK}#fans`);
    expect(a.links).toBeUndefined();
  });
});
