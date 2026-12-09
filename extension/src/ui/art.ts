import { petArt, type ArtLayer } from '../../../src/pet/art';
import type { AccessoryId, Mood, SpeciesId } from '../../../src/pet/species';
import { h, type El } from './h';

/**
 * The pet drawing, from the same path layers as the app and the NFT card,
 * so a pet looks identical on X, on DexScreener and on Petto.
 */
export interface Drawable {
  species: SpeciesId;
  mood: Mood;
  accessory: AccessoryId | null;
}

const path = (l: ArtLayer) =>
  h('path', { d: l.d, fill: l.fill, stroke: l.stroke, 'stroke-width': l.strokeWidth || null, 'stroke-linejoin': l.linejoin, 'stroke-linecap': l.linecap });

/** An <svg> of the pet, `size` px tall. */
export function petDrawing(pet: Drawable, size: number): El {
  const art = petArt(pet.species, { mood: pet.mood, accessory: pet.accessory });
  const vb = art.viewBox;
  return h(
    'svg',
    {
      xmlns: 'http://www.w3.org/2000/svg',
      width: Math.round((size * vb.w) / vb.h),
      height: size,
      viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`,
      'aria-hidden': 'true',
    },
    h('g', { opacity: art.opacity }, art.body.map(path)),
    art.accessory && h('g', { transform: `translate(0 ${art.accY})` }, path(art.accessory)),
    art.fx && path(art.fx),
  );
}
