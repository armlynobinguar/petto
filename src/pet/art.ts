import { pose } from './pose';
import { SPECIES, type AccessoryId, type Mood, type SpeciesId } from './species';

/**
 * A pet drawing as plain path layers, so the React component and the
 * server-rendered NFT card draw exactly the same pet.
 */
export interface ArtLayer {
  d: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  linejoin?: 'round';
  linecap?: 'round';
  /** Face parts that move on their own when the pet is animated: eyes blink, mouths chomp. */
  part?: 'eyes' | 'mouth';
}

export interface PetArt {
  /** viewBox for the drawing: the 120×120 body plus room for hats and effects. */
  viewBox: { x: number; y: number; w: number; h: number };
  /** Drawn at `opacity` (ghosts fade). */
  body: ArtLayer[];
  opacity: number;
  /** Accessory, drawn at full opacity and shifted down by `accY`. */
  accessory: ArtLayer | null;
  accY: number;
  /** Sparkles, drool, ghost halo. */
  fx: ArtLayer | null;
}

export const STROKE = '#111111';
export const ART_VIEWBOX = { x: -4, y: -30, w: 128, h: 162 };

export interface ArtOptions {
  mood?: Mood;
  accessory?: AccessoryId | null;
  /** Override body colour, e.g. Blobby picking up its token's colour. */
  color?: string;
}

export function petArt(species: SpeciesId, { mood = 'happy', accessory, color }: ArtOptions = {}): PetArt {
  const s = SPECIES[species];
  const shape = color && mood !== 'sick' && mood !== 'critical' && mood !== 'ghost' ? { ...s, body: color } : s;
  const p = pose(shape, mood, accessory);

  const body: ArtLayer[] = [];
  const add = (d: string, fill: string, stroke: string, strokeWidth: number, linejoin?: 'round', linecap?: 'round', part?: ArtLayer['part']) => {
    if (d) body.push({ d, fill, stroke, strokeWidth, linejoin, linecap, ...(part ? { part } : {}) });
  };
  add(shape.back, shape.backFill, STROKE, 3, 'round');
  add(shape.ears, p.earsFill, STROKE, 3, 'round');
  add(shape.head, p.body, STROKE, 3, 'round');
  add(shape.extra, shape.extraFill, shape.extraStroke, 3, 'round', 'round');
  add(shape.muzzle, shape.muzzleFill, STROKE, 3);
  add(shape.nose, shape.noseFill, STROKE, 2, 'round');
  add(p.eyesFill, STROKE, 'none', 0, undefined, undefined, 'eyes');
  add(p.eyesStroke, 'none', STROKE, 3, undefined, 'round', 'eyes');
  add(p.mouth, p.mouthFill, STROKE, 3, 'round', 'round', 'mouth');

  return {
    viewBox: ART_VIEWBOX,
    body,
    opacity: p.opacity,
    accessory: p.acc ? { d: p.acc, fill: p.accFill, stroke: STROKE, strokeWidth: 3, linejoin: 'round', linecap: 'round' } : null,
    accY: p.accY,
    fx: p.fx ? { d: p.fx, fill: p.fxFill, stroke: mood === 'ghost' ? '#FFC83D' : STROKE, strokeWidth: mood === 'ghost' ? 4 : 2, linejoin: 'round' } : null,
  };
}
