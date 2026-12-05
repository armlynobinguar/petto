import { petSvgMarkup } from '../nft/card';
import type { Pet } from '../pet/engine';

/**
 * The pet drawing as its own SVG document, for places that take an image
 * rather than markup: the share card renderer embeds it as an <img>.
 * It's paths only (no text), so it needs no fonts to draw.
 */
export function petArtSvg(pet: Pet, size: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${petSvgMarkup(pet, size / 2, 0, size)}</svg>`;
}

/** Base64 that works the same in the browser, Node and edge runtimes. */
export function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  // Chunks keep String.fromCharCode under the argument limit for big inputs.
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export const svgDataUri = (svg: string) => `data:image/svg+xml;base64,${toBase64(svg)}`;
