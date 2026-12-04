import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { clip, escapeXml, renderPetCard } from './card';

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

describe('renderPetCard', () => {
  const svg = renderPetCard(makePet(token, 'Mochi'));

  it('is a standalone square SVG', () => {
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg.match(/<svg/g)?.length).toBe(svg.match(/<\/svg>/g)?.length);
  });

  it('shows the pet, its token and its live state', () => {
    expect(svg).toContain('MOCHI THE PUPPO');
    expect(svg).toContain('$BONK · Legend · Common');
    expect(svg).toContain('THRIVING');
    for (const s of ['HEALTH', 'HUNGER', 'MOOD', 'FAMILY', 'ENERGY']) expect(svg).toContain(`>${s}<`);
    expect(svg).toContain('Data by CoinGecko API');
  });

  it('changes as the token changes', () => {
    const ghost = renderPetCard(makePet({ ...token, liquidityUsd: 50 }, 'Mochi'));
    expect(ghost).toContain('GHOST');
    expect(ghost).not.toBe(svg);
  });

  it('escapes hostile token names', () => {
    const evil = renderPetCard(makePet({ ...token, symbol: '<script>alert(1)</script>', name: 'x' }, 'Mo"chi'));
    expect(evil).not.toContain('<script');
    expect(evil).toContain('&lt;script&gt;');
    expect(evil).toContain('MO&quot;CHI');
  });

  it('never draws a bar wider than the track', () => {
    const widths = [...svg.matchAll(/<rect x="150" y="\d+" width="([\d.]+)"/g)].map((m) => Number(m[1]));
    expect(widths.length).toBeGreaterThan(5);
    for (const w of widths) expect(w).toBeLessThanOrEqual(340);
  });
});

describe('escapeXml', () => {
  it('escapes markup and drops control characters', () => {
    expect(escapeXml(`<a href="x">'&'</a>\u0007`)).toBe('&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;');
  });
});

describe('clip', () => {
  it('keeps short text and shortens long text by characters', () => {
    expect(clip('PUPPO', 10)).toBe('PUPPO');
    expect(clip('ABCDEFGHIJKL', 6)).toBe('ABCDE…');
    expect([...clip('🐶🐶🐶🐶🐶', 3)]).toHaveLength(3);
  });
});
