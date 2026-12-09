import { ticker } from '../../../src/nft/metadata';
import { MOOD_LABEL, MOOD_STAGE } from '../../../src/pet/species';
import type { Lookup } from '../pet/client';
import { profileUrl } from '../pet/summary';
import type { WatchItem } from '../settings';
import { petDrawing } from './art';
import { h, type El } from './h';
import { titleOf } from './views';

/** One watched pet in the popup: live when its lookup came back, a placeholder while it loads or naps. */
export function watchRow(item: WatchItem, r: Lookup | null | undefined, origin: string): El {
  const remove = h(
    'button',
    { type: 'button', class: 'remove', 'data-remove': item.mint, 'aria-label': `Stop watching ${item.name || item.symbol}` },
    'Remove',
  );
  const link = h('a', { class: 'link', href: profileUrl(origin, item.mint), target: '_blank', rel: 'noopener noreferrer' }, 'Open');
  const label = item.symbol ? ticker(item.symbol) : `${item.mint.slice(0, 4)}…${item.mint.slice(-4)}`;

  if (r?.status === 'ok') {
    const p = r.pet;
    return h(
      'li',
      { class: 'pet' },
      h('span', { class: 'face', style: `background:${MOOD_STAGE[p.mood]}` }, petDrawing(p, 40)),
      h(
        'div',
        {},
        h('p', { class: 'name' }, titleOf(p)),
        h('p', { class: 'meta' }, [ticker(p.symbol), p.change24h && `${p.change24h} today`, r.stale && 'last check-up'].filter(Boolean).join(' · ')),
      ),
      h('div', { class: 'side' }, h('span', { class: 'chip', style: `background:${MOOD_STAGE[p.mood]}` }, MOOD_LABEL[p.mood]), link, remove),
    );
  }

  const note =
    r === undefined
      ? 'Checking on it…'
      : r?.status === 'none'
        ? 'No market data right now'
        : r?.status === 'busy'
          ? 'Petto is catching its breath'
          : 'Napping, try again soon';
  return h(
    'li',
    { class: 'pet' },
    h('span', { class: 'face', style: 'background:#fff' }, petDrawing({ species: 'blobby', mood: r === undefined ? 'happy' : 'hungry', accessory: null }, 40)),
    h('div', {}, h('p', { class: 'name' }, item.name || label), h('p', { class: 'meta' }, `${label} · ${note}`)),
    h('div', { class: 'side' }, link, remove),
  );
}

export const emptyRow = () =>
  h('li', { class: 'empty' }, 'No pets yet. Press WATCH on any pet card on X, DEX Screener or pump.fun, or paste a token mint below.');

/** A switch in the popup. */
export function toggleRow(id: string, label: string, on: boolean): El {
  return h('li', {}, h('label', { class: 'toggle' }, h('span', {}, label), h('input', { type: 'checkbox', 'data-toggle': id, checked: on })));
}
