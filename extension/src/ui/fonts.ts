import { BODY, DISPLAY } from './styles';

/**
 * Loads Petto's two fonts from the extension itself, never from a font CDN,
 * so no third party learns which pages you visit. Fonts added to
 * `document.fonts` reach into shadow roots, where @font-face can't be
 * declared. If a page refuses them, the fallbacks in DISPLAY and BODY are used.
 */
let loaded = false;

export function loadFonts(doc: Document = document): void {
  if (loaded || typeof FontFace === 'undefined') return;
  loaded = true;
  const faces = [
    new FontFace('Petto Display', `url(${chrome.runtime.getURL('fonts/archivo-black-latin-400.woff')})`, { weight: '400' }),
    new FontFace('Petto Body', `url(${chrome.runtime.getURL('fonts/space-grotesk-latin-700.woff')})`, { weight: '500 700' }),
  ];
  for (const f of faces) {
    doc.fonts.add(f);
    f.load().catch(() => {
      /* The fallbacks are fine. */
    });
  }
}

export { BODY, DISPLAY };
