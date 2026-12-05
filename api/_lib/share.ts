import { SHARE_FONTS } from '../../src/share/card';

/**
 * Shared pieces of the share endpoints (`api/share.ts`, `api/share-image.ts`).
 */

/** Font files under public/, fetched from the same site that serves the card. */
const FONT_FILES = [
  { name: SHARE_FONTS.display, path: '/fonts/archivo-black-latin-400.woff', weight: 400 },
  { name: SHARE_FONTS.body, path: '/fonts/space-grotesk-latin-700.woff', weight: 700 },
] as const;

export type ShareFont = { name: string; data: ArrayBuffer; weight: 400 | 700; style: 'normal' };

let fonts: Promise<ShareFont[]> | undefined;

/**
 * Loads the card fonts once per instance. A failed load is forgotten, so the
 * next request tries again instead of failing forever.
 */
export function loadShareFonts(origin: string): Promise<ShareFont[]> {
  fonts ??= Promise.all(
    FONT_FILES.map(async (f) => {
      const res = await fetch(new URL(f.path, origin));
      if (!res.ok) throw new Error(`Font ${f.path} answered ${res.status}`);
      return { name: f.name, data: await res.arrayBuffer(), weight: f.weight, style: 'normal' as const };
    }),
  ).catch((e: unknown) => {
    fonts = undefined;
    throw e;
  });
  return fonts;
}

/** "playpetto.xyz" for the card's footer. */
export const siteLabel = (origin: string) => new URL(origin).host;
