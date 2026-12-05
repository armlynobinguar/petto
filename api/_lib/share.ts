import { escapeXml } from '../../src/nft/card';
import { SHARE_CARD, SHARE_FONTS } from '../../src/share/card';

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

export interface SharePageMeta {
  /** Where people who open the link end up. */
  redirect: string;
  title: string;
  description: string;
  /** Canonical URL of this share page. */
  url?: string;
  image: string;
  imageAlt: string;
}

/**
 * The page behind a shared link: preview tags for X and other crawlers
 * (which don't run JavaScript), and an instant redirect for people. Every
 * value is escaped, since token names and symbols come from anyone.
 */
export function sharePageHtml(m: SharePageMeta): string {
  const e = escapeXml;
  const tags = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'Petto'],
    ['property', 'og:title', m.title],
    ['property', 'og:description', m.description],
    ['property', 'og:image', m.image],
    ['property', 'og:image:width', String(SHARE_CARD.width)],
    ['property', 'og:image:height', String(SHARE_CARD.height)],
    ['property', 'og:image:alt', m.imageAlt],
    ...(m.url ? [['property', 'og:url', m.url]] : []),
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', m.title],
    ['name', 'twitter:description', m.description],
    ['name', 'twitter:image', m.image],
    ['name', 'twitter:image:alt', m.imageAlt],
  ].map(([attr, key, value]) => `<meta ${attr}="${key}" content="${e(value)}" />`);

  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    `<title>${e(m.title)}</title>`,
    `<meta name="description" content="${e(m.description)}" />`,
    '<meta name="robots" content="noindex" />',
    `<link rel="canonical" href="${e(m.redirect)}" />`,
    ...tags,
    `<meta http-equiv="refresh" content="0; url=${e(m.redirect)}" />`,
    '</head>',
    '<body>',
    `<p><a href="${e(m.redirect)}">Open ${e(m.title)}</a></p>`,
    '</body>',
    '</html>',
  ].join('\n');
}
