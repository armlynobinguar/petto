import { ticker } from '../../../src/nft/metadata';
import { MOOD_LABEL, MOOD_STAGE, SPECIES } from '../../../src/pet/species';
import type { PetStats } from '../../../src/pet/engine';
import type { PetSummary } from '../pet/summary';
import { petDrawing } from './art';
import { h, type El } from './h';

/**
 * The extension's views, as element trees: the small badge next to a mint
 * or $TICKER, the card it opens, the pet in the corner of token pages, and
 * what shows when Petto can't answer.
 */
const STATS: { key: keyof PetStats; label: string; color: string }[] = [
  { key: 'health', label: 'HEALTH', color: '#7CF5C4' },
  { key: 'hunger', label: 'HUNGER', color: '#FFB8D9' },
  { key: 'mood', label: 'MOOD', color: '#9FD8FF' },
  { key: 'family', label: 'FAMILY', color: '#B79CFF' },
  { key: 'energy', label: 'ENERGY', color: '#FF9A8B' },
];

export const titleOf = (p: PetSummary) => `${p.name} the ${SPECIES[p.species].name}`;
const moodBg = (p: PetSummary) => `background:${MOOD_STAGE[p.mood]}`;

/** One line about today, from the pet's own numbers. */
export function todayLine(p: PetSummary): string {
  const parts = [p.change24h && `${p.change24h} today`, p.volume24h && `${p.volume24h} traded`, p.liquidity && `${p.liquidity} liquidity`].filter(Boolean);
  return parts.join(' · ');
}

/** The small pill next to a mint or cashtag. */
export function badgeView(p: PetSummary, stale = false): El {
  const label = `${titleOf(p)}, the ${ticker(p.symbol)} pet, is ${MOOD_LABEL[p.mood].toLowerCase()}. Open its card.`;
  return h(
    'button',
    {
      type: 'button',
      class: `badge${stale ? ' stale' : ''}`,
      style: moodBg(p),
      'aria-label': label,
      title: `${titleOf(p)} · ${MOOD_LABEL[p.mood]}`,
      'data-mint': p.mint,
    },
    petDrawing(p, 18),
    h('span', { class: 'badge-mood' }, MOOD_LABEL[p.mood]),
  );
}

export interface CardOptions {
  watched: boolean;
  stale?: boolean;
}

/** The pet's card: mood, today, its five stats and links. */
export function cardView(p: PetSummary, { watched, stale }: CardOptions): El {
  const sp = SPECIES[p.species];
  const today = todayLine(p);
  return h(
    'div',
    { class: 'card', role: 'dialog', 'aria-label': `${titleOf(p)}, the ${ticker(p.symbol)} pet` },
    h('div', { class: 'stage', style: moodBg(p) }, petDrawing(p, 96), h('span', { class: 'chip' }, MOOD_LABEL[p.mood])),
    h(
      'div',
      { class: 'body' },
      h('h3', { class: 'title' }, titleOf(p).toUpperCase()),
      h('p', { class: 'sub' }, `${ticker(p.symbol)} · ${p.tokenName} · ${p.stage} · ${sp.rarity}`),
      today && h('p', { class: 'today' }, today),
      h(
        'ul',
        { class: 'stats' },
        STATS.map((s) =>
          h(
            'li',
            { class: 'stat' },
            h('span', { class: 'stat-label' }, s.label),
            h('span', { class: 'bar' }, h('span', { class: 'fill', style: `width:${p.stats[s.key]}%;background:${s.color}` })),
            h('span', { class: 'stat-value' }, String(p.stats[s.key])),
          ),
        ),
      ),
      p.traits.length > 0 && h('p', { class: 'traits' }, p.traits.slice(0, 3).join(' · ')),
      h(
        'div',
        { class: 'actions' },
        h('a', { class: 'btn btn-primary', href: p.profileUrl, target: '_blank', rel: 'noopener noreferrer' }, 'OPEN PET'),
        h(
          'button',
          { type: 'button', class: `btn${watched ? ' on' : ''}`, 'data-action': 'watch', 'aria-pressed': watched ? 'true' : 'false' },
          watched ? 'WATCHING' : 'WATCH',
        ),
      ),
      h('p', { class: 'foot' }, stale ? 'Petto is busy, so this is the last check-up. ' : '', 'Data by CoinGecko API'),
    ),
  );
}

/** The pet in the corner of a token's own page. Click opens the card. */
export function cornerView(p: PetSummary, stale = false): El {
  return h(
    'div',
    { class: 'corner' },
    h(
      'button',
      {
        type: 'button',
        class: `corner-pet${stale ? ' stale' : ''}`,
        style: moodBg(p),
        'data-action': 'open',
        'aria-label': `${titleOf(p)} is ${MOOD_LABEL[p.mood].toLowerCase()}. Open its card.`,
      },
      petDrawing(p, 64),
      h('span', { class: 'chip' }, `${ticker(p.symbol)} · ${MOOD_LABEL[p.mood]}`),
    ),
    h('button', { type: 'button', class: 'close', 'data-action': 'close', 'aria-label': 'Hide the pet on this page' }, '×'),
  );
}

/** Shown in the corner when a token page's pet can't be loaded right now. */
export function nappingView(reason: 'busy' | 'error', retryInS?: number): El {
  const text =
    reason === 'busy' ? `Petto is catching its breath. Trying again${retryInS ? ` in ${retryInS}s` : ' soon'}.` : "Couldn't reach Petto. Your pet is napping.";
  return h(
    'div',
    { class: 'corner' },
    h(
      'div',
      { class: 'corner-pet napping', role: 'status' },
      petDrawing({ species: 'blobby', mood: 'hungry', accessory: null }, 48),
      h('span', { class: 'napping-text' }, text),
      reason === 'error' && h('button', { type: 'button', class: 'btn', 'data-action': 'retry' }, 'TRY AGAIN'),
    ),
    h('button', { type: 'button', class: 'close', 'data-action': 'close', 'aria-label': 'Hide the pet on this page' }, '×'),
  );
}
