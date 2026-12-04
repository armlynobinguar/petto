import { petArt, type ArtLayer } from '../pet/art';
import type { Pet } from '../pet/engine';
import { MOOD_LABEL, MOOD_STAGE, SPECIES } from '../pet/species';
import { ticker } from './metadata';

/**
 * The pet NFT's image: a square "Sticker Brutal" card rendered as a
 * standalone SVG string (no React, no fonts to fetch), so an edge function
 * can serve it and wallets can show it.
 */
export const CARD_SIZE = 600;

const INK = '#111111';
const YELLOW = '#FFE14D';
const PAPER = '#FFFFFF';
const DISPLAY = "'Archivo Black', 'Arial Black', Impact, sans-serif";
const BODY = "'Space Grotesk', 'Segoe UI', Arial, sans-serif";

const STAT_COLORS = { health: '#7CF5C4', hunger: '#FFB8D9', mood: '#9FD8FF', family: '#B79CFF', energy: '#FF9A8B' } as const;
const STAT_LABELS = { health: 'HEALTH', hunger: 'HUNGER', mood: 'MOOD', family: 'FAMILY', energy: 'ENERGY' } as const;

/** Escapes text for SVG. Token names and symbols come from anyone, so nothing is trusted. */
export function escapeXml(s: string): string {
  return (
    s
      // Control characters are invalid in XML 1.0.
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;')
  );
}

/** Shortens long text so it can't run off the card. */
export function clip(s: string, max: number): string {
  const chars = [...s];
  return chars.length <= max ? s : `${chars.slice(0, max - 1).join('')}…`;
}

function layer(l: ArtLayer): string {
  const attrs = [`d="${l.d}"`, `fill="${l.fill}"`, `stroke="${l.stroke}"`];
  if (l.strokeWidth) attrs.push(`stroke-width="${l.strokeWidth}"`);
  if (l.linejoin) attrs.push(`stroke-linejoin="${l.linejoin}"`);
  if (l.linecap) attrs.push(`stroke-linecap="${l.linecap}"`);
  return `<path ${attrs.join(' ')}/>`;
}

/** The pet drawing as a nested <svg> placed at (x, y) and `h` tall. */
export function petSvgMarkup(pet: Pet, x: number, y: number, h: number): string {
  const art = petArt(pet.species, { mood: pet.mood, accessory: pet.accessory });
  const vb = art.viewBox;
  const w = (h * vb.w) / vb.h;
  return [
    `<svg x="${x - w / 2}" y="${y}" width="${w}" height="${h}" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}">`,
    `<g opacity="${art.opacity}">${art.body.map(layer).join('')}</g>`,
    art.accessory ? `<g transform="translate(0 ${art.accY})">${layer(art.accessory)}</g>` : '',
    art.fx ? layer(art.fx) : '',
    '</svg>',
  ].join('');
}

export function renderPetCard(pet: Pet): string {
  const S = CARD_SIZE;
  const sp = SPECIES[pet.species];
  const moodLabel = MOOD_LABEL[pet.mood];
  const name = escapeXml(clip(`${pet.name} the ${sp.name}`.toUpperCase(), 22));
  const sub = escapeXml(clip(`${ticker(pet.token.symbol)} · ${pet.stage} · ${sp.rarity}`, 40));
  const chipW = 24 + moodLabel.length * 13;

  const stats = (Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[]).map((k, i) => {
    const y = 420 + i * 24;
    const v = Math.round(Math.max(0, Math.min(100, pet.stats[k])));
    return [
      `<text x="48" y="${y + 13}" font-family="${DISPLAY}" font-size="14">${STAT_LABELS[k]}</text>`,
      `<rect x="150" y="${y}" width="340" height="16" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>`,
      v > 0 ? `<rect x="150" y="${y}" width="${3.4 * v}" height="16" fill="${STAT_COLORS[k]}" stroke="${INK}" stroke-width="3"/>` : '',
      `<text x="552" y="${y + 13}" text-anchor="end" font-family="${DISPLAY}" font-size="14">${v}</text>`,
    ].join('');
  });

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" role="img">`,
    `<title>${name} · ${escapeXml(moodLabel)}</title>`,
    `<rect width="${S}" height="${S}" fill="${YELLOW}"/>`,
    `<rect x="32" y="32" width="552" height="552" fill="${INK}"/>`,
    `<rect x="22" y="22" width="552" height="552" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>`,
    // Header: brand sticker and mood chip.
    `<g transform="rotate(-3 100 62)"><rect x="44" y="42" width="116" height="38" fill="${YELLOW}" stroke="${INK}" stroke-width="4"/>`,
    `<text x="102" y="70" text-anchor="middle" font-family="${DISPLAY}" font-size="22">PETTO</text></g>`,
    `<rect x="${552 - chipW}" y="44" width="${chipW}" height="34" fill="${MOOD_STAGE[pet.mood]}" stroke="${INK}" stroke-width="4"/>`,
    `<text x="${552 - chipW / 2}" y="68" text-anchor="middle" font-family="${DISPLAY}" font-size="18">${escapeXml(moodLabel)}</text>`,
    // Stage with the pet.
    `<rect x="48" y="96" width="504" height="230" fill="${MOOD_STAGE[pet.mood]}" stroke="${INK}" stroke-width="4"/>`,
    petSvgMarkup(pet, S / 2, 104, 214),
    // Name and stats.
    `<text x="48" y="372" font-family="${DISPLAY}" font-size="32">${name}</text>`,
    `<text x="48" y="400" font-family="${BODY}" font-weight="700" font-size="18">${sub}</text>`,
    ...stats,
    `<text x="48" y="558" font-family="${BODY}" font-weight="700" font-size="13">LIVE ON SOLANA DEVNET · Data by CoinGecko API</text>`,
    '</svg>',
  ].join('');
}
