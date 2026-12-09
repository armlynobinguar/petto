import { isSolanaAddress } from '../../src/nft/address';
import { SITES, type SiteId } from './sites';

/**
 * What the user chose in the popup: which sites Petto runs on, whether it
 * pops a pet up in the corner of token pages, and the pets they watch.
 * Stored in chrome.storage.sync so it follows them between computers.
 */
export interface WatchItem {
  mint: string;
  symbol: string;
  name: string;
}

export interface Settings {
  sites: Record<SiteId, boolean>;
  /** Small pets next to mints and $TICKERs in posts and pages. */
  badges: boolean;
  /** A pet in the corner of a token's own page. */
  cornerPet: boolean;
  watchlist: WatchItem[];
}

export const SETTINGS_KEY = 'petto:settings';
/** chrome.storage.sync allows 8 KB per item; 30 pets stays well inside it. */
export const MAX_WATCH = 30;

export function defaults(): Settings {
  return { sites: Object.fromEntries(SITES.map((s) => [s.id, true])) as Record<SiteId, boolean>, badges: true, cornerPet: true, watchlist: [] };
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Reads stored settings, falling back to the defaults for anything missing or malformed. */
export function sanitize(raw: unknown): Settings {
  const out = defaults();
  if (!raw || typeof raw !== 'object') return out;
  const r = raw as Partial<Record<keyof Settings, unknown>>;
  if (r.sites && typeof r.sites === 'object') {
    for (const s of SITES) {
      const v = (r.sites as Record<string, unknown>)[s.id];
      if (typeof v === 'boolean') out.sites[s.id] = v;
    }
  }
  if (typeof r.badges === 'boolean') out.badges = r.badges;
  if (typeof r.cornerPet === 'boolean') out.cornerPet = r.cornerPet;
  if (Array.isArray(r.watchlist)) {
    for (const w of r.watchlist) {
      const item = w as Partial<WatchItem> | null;
      if (item && isSolanaAddress(item.mint))
        out.watchlist = watch(out.watchlist, { mint: item.mint, symbol: text(item.symbol, 12), name: text(item.name, 40) });
    }
  }
  return out;
}

export const isWatched = (list: WatchItem[], mint: string) => list.some((w) => w.mint === mint);

/** Adds a pet to the top of the watchlist (or refreshes its names), keeping at most MAX_WATCH. */
export function watch(list: WatchItem[], item: WatchItem): WatchItem[] {
  if (!isSolanaAddress(item.mint)) return list;
  const existing = list.find((w) => w.mint === item.mint);
  if (existing) return list.map((w) => (w.mint === item.mint ? { ...w, symbol: item.symbol || w.symbol, name: item.name || w.name } : w));
  return [item, ...list].slice(0, MAX_WATCH);
}

export const unwatch = (list: WatchItem[], mint: string) => list.filter((w) => w.mint !== mint);

export async function loadSettings(area: chrome.storage.StorageArea = chrome.storage.sync): Promise<Settings> {
  try {
    return sanitize((await area.get(SETTINGS_KEY))[SETTINGS_KEY]);
  } catch {
    return defaults();
  }
}

/** Applies a change to the stored settings and returns the result. */
export async function updateSettings(change: (s: Settings) => Settings, area: chrome.storage.StorageArea = chrome.storage.sync): Promise<Settings> {
  const next = sanitize(change(await loadSettings(area)));
  await area.set({ [SETTINGS_KEY]: next });
  return next;
}
