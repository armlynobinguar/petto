export type BrowserId = 'chrome' | 'brave' | 'edge' | 'firefox' | 'opera' | 'arc' | 'safari' | 'other';

export interface BrowserInfo {
  id: BrowserId;
  name: string;
  letter: string;
  store: string;
  /** Store listing URL, once the extension is published. */
  url: string | null;
  supported: boolean;
}

// Brave, Arc and Opera install from the Chrome Web Store, so one Chrome build covers them.
const CHROME_STORE = import.meta.env.VITE_EXT_CHROME_URL || null;
const EDGE_STORE = import.meta.env.VITE_EXT_EDGE_URL || null;
const FIREFOX_STORE = import.meta.env.VITE_EXT_FIREFOX_URL || null;

export const BROWSERS: Record<BrowserId, BrowserInfo> = {
  chrome: { id: 'chrome', name: 'Chrome', letter: 'C', store: 'Chrome Web Store', url: CHROME_STORE, supported: true },
  brave: { id: 'brave', name: 'Brave', letter: 'B', store: 'Chrome Web Store', url: CHROME_STORE, supported: true },
  edge: { id: 'edge', name: 'Edge', letter: 'E', store: 'Edge Add-ons', url: EDGE_STORE, supported: true },
  // The download is a Chrome build: Firefox needs its own signed build, so it waits for a store listing.
  firefox: {
    id: 'firefox',
    name: 'Firefox',
    letter: 'F',
    store: FIREFOX_STORE ? 'Firefox Add-ons' : 'Coming soon',
    url: FIREFOX_STORE,
    supported: Boolean(FIREFOX_STORE),
  },
  opera: { id: 'opera', name: 'Opera', letter: 'O', store: 'Chrome Web Store', url: CHROME_STORE, supported: true },
  arc: { id: 'arc', name: 'Arc', letter: 'A', store: 'Chrome Web Store', url: CHROME_STORE, supported: true },
  safari: { id: 'safari', name: 'Safari', letter: 'S', store: 'Coming soon', url: null, supported: false },
  other: { id: 'other', name: 'your browser', letter: '?', store: 'Chrome Web Store', url: CHROME_STORE, supported: true },
};

/** Browsers the extension installs on today, in the order the site lists them. */
export const INSTALLABLE: BrowserInfo[] = (['chrome', 'brave', 'edge', 'firefox', 'opera', 'arc'] as BrowserId[])
  .map((id) => BROWSERS[id])
  .filter((b) => b.supported);

/** Best-effort browser detection. Brave hides its UA, so check its API first. */
export async function detectBrowser(): Promise<BrowserId> {
  if (typeof navigator === 'undefined') return 'other';
  const nav = navigator as Navigator & { brave?: { isBrave?: () => Promise<boolean> } };
  try {
    if (nav.brave?.isBrave && (await nav.brave.isBrave())) return 'brave';
  } catch {
    /* not Brave */
  }
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'edge';
  if (/OPR\//.test(ua)) return 'opera';
  if (/Firefox\//.test(ua)) return 'firefox';
  if (/Chrome\//.test(ua)) {
    // Arc exposes its theme as a CSS variable.
    if (getComputedStyle(document.documentElement).getPropertyValue('--arc-palette-title')) return 'arc';
    return 'chrome';
  }
  if (/Safari\//.test(ua)) return 'safari';
  return 'other';
}

export function isMobile(): boolean {
  return typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}
