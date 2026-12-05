import { describe, expect, it } from 'vitest';
import { makePet, type TokenMarket } from '../pet/engine';
import { SHARE_CARD, shareCardTree, type CardChild, type CardNode } from './card';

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

const nodes = (n: CardChild): CardNode[] => {
  if (typeof n === 'string') return [];
  const kids = n.props.children == null ? [] : Array.isArray(n.props.children) ? n.props.children : [n.props.children];
  return [n, ...kids.flatMap(nodes)];
};
const texts = (n: CardChild): string[] => {
  if (typeof n === 'string') return [n];
  const kids = n.props.children == null ? [] : Array.isArray(n.props.children) ? n.props.children : [n.props.children];
  return kids.flatMap(texts);
};

describe('shareCardTree', () => {
  const tree = shareCardTree(makePet(token, 'Mochi'), { site: 'playpetto.xyz' });

  it('is a 1200×630 card', () => {
    expect(tree.props.style).toMatchObject({ width: SHARE_CARD.width, height: SHARE_CARD.height });
  });

  it('shows the pet, its token, mood, quote and stats', () => {
    const all = texts(tree);
    expect(all).toContain('MOCHI');
    expect(all).toContain('$BONK · Puppo · Legend · Common');
    expect(all).toContain('THRIVING');
    expect(all.some((t) => t.startsWith('“Best day ever!'))).toBe(true);
    for (const s of ['HEALTH', 'HUNGER', 'MOOD', 'FAMILY', 'ENERGY']) expect(all).toContain(s);
    expect(all).toContain('playpetto.xyz');
    expect(all.some((t) => t.includes('Data by CoinGecko API'))).toBe(true);
  });

  it('embeds the pet drawing as an SVG image', () => {
    const img = nodes(tree).find((n) => n.type === 'img');
    expect(img?.props.src?.startsWith('data:image/svg+xml;base64,')).toBe(true);
  });

  it('gives every box with several children a flex layout, as the renderer requires', () => {
    for (const n of nodes(tree)) {
      if (n.type === 'div' && Array.isArray(n.props.children) && n.props.children.length > 1) expect(n.props.style?.display).toBe('flex');
    }
  });

  it('clamps stats to 0–100', () => {
    const wild = makePet({ ...token, change24h: 900 }, 'Mochi');
    wild.stats.mood = 140;
    wild.stats.energy = -5;
    const all = texts(shareCardTree(wild, { site: 'x' }));
    expect(all).toContain('100');
    expect(all).toContain('0');
    expect(all).not.toContain('140');
  });

  it('shortens long names and symbols so they stay on the card', () => {
    const long = shareCardTree(makePet({ ...token, symbol: 'SUPERLONGTICKERNAME' }, 'Duchessiamverylong'), { site: 'x' });
    const all = texts(long);
    expect(all).toContain('DUCHESSIAMVER…');
    expect(all.find((t) => t.includes('Puppo'))).toMatch(/^\$SUPERLONGT… · Puppo/);
  });
});
