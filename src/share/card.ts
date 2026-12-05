import { clip } from '../nft/card';
import { ticker } from '../nft/metadata';
import { petSays, type Pet } from '../pet/engine';
import { MOOD_LABEL, MOOD_STAGE, SPECIES } from '../pet/species';
import { petArtSvg, svgDataUri } from './art';

/**
 * The 1200×630 share card, the image under a shared pet's link on X.
 *
 * Laid out as a plain element tree (the shape React elements have), which
 * the edge renderer turns into a PNG. No JSX and no React import, so the
 * same code runs in tests and in the edge function. The renderer only does
 * flexbox, so every box with more than one child sets `display: flex`.
 */
export const SHARE_CARD = { width: 1200, height: 630 } as const;

export const SHARE_FONTS = { display: 'Archivo Black', body: 'Space Grotesk' } as const;

const INK = '#111111';
const YELLOW = '#FFE14D';
const PAPER = '#FFFFFF';
const STAT_COLORS = { health: '#7CF5C4', hunger: '#FFB8D9', mood: '#9FD8FF', family: '#B79CFF', energy: '#FF9A8B' } as const;
const STAT_LABELS = { health: 'HEALTH', hunger: 'HUNGER', mood: 'MOOD', family: 'FAMILY', energy: 'ENERGY' } as const;

type Style = Record<string, string | number>;
export interface CardNode {
  type: string;
  props: { style?: Style; children?: CardChild | CardChild[]; src?: string; width?: number; height?: number };
}
export type CardChild = CardNode | string;

const box = (style: Style, ...children: CardChild[]): CardNode => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
});

const text = (style: Style, value: string): CardNode => ({ type: 'div', props: { style: { display: 'flex', ...style }, children: value } });

function statRow(label: string, value: number, color: string): CardNode {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  return box(
    { alignItems: 'center', gap: 14, height: 30 },
    text({ width: 104, fontFamily: SHARE_FONTS.display, fontSize: 18 }, label),
    box(
      { position: 'relative', width: 330, height: 22, background: PAPER, border: `3px solid ${INK}` },
      box({ position: 'absolute', left: -3, top: -3, width: `${v}%`, height: 22, background: color, border: v > 0 ? `3px solid ${INK}` : 'none' }),
    ),
    text({ width: 44, justifyContent: 'flex-end', fontFamily: SHARE_FONTS.display, fontSize: 18 }, String(v)),
  );
}

export interface ShareCardOptions {
  /** Shown in the footer, e.g. "playpetto.xyz". */
  site: string;
}

export function shareCardTree(pet: Pet, { site }: ShareCardOptions): CardNode {
  const sp = SPECIES[pet.species];
  const mood = MOOD_LABEL[pet.mood];
  const name = clip(pet.name.toUpperCase(), 14);
  // Archivo Black is wide: long names step down so they stay on one line.
  const nameSize = name.length <= 8 ? 72 : name.length <= 11 ? 56 : 46;
  const sub = clip(`${clip(ticker(pet.token.symbol), 12)} · ${sp.name} · ${pet.stage} · ${sp.rarity}`, 40);
  const quote = clip(petSays(pet), 96);
  const stats = (Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]).map((k) => statRow(STAT_LABELS[k], pet.stats[k], STAT_COLORS[k]));

  return box(
    { width: SHARE_CARD.width, height: SHARE_CARD.height, background: YELLOW, position: 'relative', fontFamily: SHARE_FONTS.body, color: INK },
    // Hard offset shadow, then the card itself.
    box({ position: 'absolute', left: 44, top: 44, width: 1128, height: 558, background: INK }),
    box(
      { position: 'absolute', left: 28, top: 28, width: 1128, height: 558, background: PAPER, border: `6px solid ${INK}`, padding: 28, gap: 32 },
      // The pet on its mood-coloured stage.
      box(
        {
          width: 490,
          height: 490,
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          background: MOOD_STAGE[pet.mood],
          border: `5px solid ${INK}`,
        },
        { type: 'img', props: { src: svgDataUri(petArtSvg(pet, 400)), width: 400, height: 400 } },
      ),
      box(
        { flexDirection: 'column', width: 538, gap: 12 },
        box(
          { alignItems: 'center', justifyContent: 'space-between' },
          text(
            { fontFamily: SHARE_FONTS.display, fontSize: 28, background: YELLOW, border: `4px solid ${INK}`, padding: '4px 16px', transform: 'rotate(-3deg)' },
            'PETTO',
          ),
          text({ fontFamily: SHARE_FONTS.display, fontSize: 24, background: MOOD_STAGE[pet.mood], border: `4px solid ${INK}`, padding: '4px 14px' }, mood),
        ),
        text({ fontFamily: SHARE_FONTS.display, fontSize: nameSize, lineHeight: 1, marginTop: 6 }, name),
        text({ fontSize: 24, fontWeight: 700 }, sub),
        text({ fontSize: 20, fontWeight: 700, background: '#F6F6F0', border: `3px solid ${INK}`, padding: '8px 12px', lineHeight: 1.3 }, `“${quote}”`),
        box({ flexDirection: 'column', gap: 4, marginTop: 4 }, ...stats),
        box(
          { marginTop: 'auto', justifyContent: 'space-between', fontSize: 16, fontWeight: 700 },
          text({}, site),
          text({}, 'Live market data · Data by CoinGecko API'),
        ),
      ),
    ),
  );
}
