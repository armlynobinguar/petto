import { describe, expect, it } from 'vitest';
import { petSvgMarkup } from '../../../src/nft/card';
import { makePet } from '../../../src/pet/engine';
import { petDrawing } from './art';
import { toHtml } from './h';

const paths = (svg: string) => [...svg.matchAll(/<path [^>]*\/>/g)].map((m) => m[0].match(/d="([^"]*)"/)?.[1]);

describe('petDrawing', () => {
  it('draws the same paths as the NFT card, for every mood', () => {
    const base = {
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'BONK',
      name: 'Bonk',
      priceUsd: 1,
      change1h: 0,
      volume24h: 5e5,
      marketCapUsd: 1e8,
      buys24h: 300,
      sells24h: 200,
    };
    for (const t of [
      { ...base, change24h: 30, liquidityUsd: 2e6 },
      { ...base, change24h: 0, liquidityUsd: 0, volume24h: 0 },
    ]) {
      const pet = makePet(t);
      const ours = toHtml(petDrawing(pet, 64));
      expect(paths(ours)).toEqual(paths(petSvgMarkup(pet, 0, 0, 64)));
      expect(ours).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="\d+" height="64" viewBox="-4 -30 128 162" aria-hidden="true">/);
    }
  });

  it('draws the accessory and fades ghosts', () => {
    const crowned = toHtml(petDrawing({ species: 'puppo', mood: 'happy', accessory: 'crown' }, 40));
    expect(crowned).toContain('translate(0 ');
    const ghost = toHtml(petDrawing({ species: 'kitto', mood: 'ghost', accessory: null }, 40));
    expect(ghost).toMatch(/<g opacity="0\.\d+">/);
  });
});
