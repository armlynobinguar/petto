import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { petArtSvg, svgDataUri, toBase64 } from './art';

const token: TokenMarket = {
  address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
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

describe('petArtSvg', () => {
  const svg = petArtSvg(makePet(token), 300);

  it('is a standalone square SVG document', () => {
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">')).toBe(true);
    expect(svg.match(/<svg/g)?.length).toBe(svg.match(/<\/svg>/g)?.length);
  });

  it('draws with paths only, so it needs no fonts', () => {
    expect(svg).toContain('<path');
    expect(svg).not.toContain('<text');
  });

  it('follows the mood', () => {
    expect(petArtSvg(makePet({ ...token, liquidityUsd: 50 }), 300)).not.toBe(svg);
  });
});

describe('toBase64', () => {
  it('matches Node for ASCII and for UTF-8', () => {
    for (const s of ['<svg/>', 'Mochi · 猫 🚀', '']) expect(toBase64(s)).toBe(Buffer.from(s, 'utf8').toString('base64'));
  });

  it('handles inputs bigger than one chunk', () => {
    const big = 'a'.repeat(100_000);
    expect(toBase64(big)).toBe(Buffer.from(big).toString('base64'));
  });
});

describe('svgDataUri', () => {
  it('round-trips the SVG', () => {
    const uri = svgDataUri('<svg>é</svg>');
    expect(uri.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(Buffer.from(uri.split(',')[1], 'base64').toString('utf8')).toBe('<svg>é</svg>');
  });
});
