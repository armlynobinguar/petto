import { describe, expect, it } from 'vitest';
import { defaults, isWatched, loadSettings, MAX_WATCH, sanitize, SETTINGS_KEY, unwatch, updateSettings, watch } from './settings';
import { SITES } from './sites';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const WIF = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm';

/** An in-memory chrome.storage area. */
function area(initial: Record<string, unknown> = {}): chrome.storage.StorageArea & { data: Record<string, unknown> } {
  const data = { ...initial };
  return {
    data,
    get: async (k) => (typeof k === 'string' ? (k in data ? { [k]: data[k] } : {}) : { ...data }),
    set: async (items) => void Object.assign(data, items),
    remove: async (k) => void [k].flat().forEach((key) => delete data[key]),
  };
}

describe('settings', () => {
  it('turns every site on by default', () => {
    const d = defaults();
    expect(SITES.every((s) => d.sites[s.id])).toBe(true);
    expect(d).toMatchObject({ badges: true, cornerPet: true, watchlist: [] });
  });

  it('keeps what was stored and repairs the rest', () => {
    const s = sanitize({
      sites: { x: false, pumpfun: 'yes', evil: false },
      badges: false,
      watchlist: [{ mint: BONK, symbol: 'BONK', name: 'Ember' }, { mint: 'nope' }, null],
    });
    expect(s.sites.x).toBe(false);
    expect(s.sites.pumpfun).toBe(true);
    expect('evil' in s.sites).toBe(false);
    expect(s.badges).toBe(false);
    expect(s.cornerPet).toBe(true);
    expect(s.watchlist).toEqual([{ mint: BONK, symbol: 'BONK', name: 'Ember' }]);
    expect(sanitize('garbage')).toEqual(defaults());
  });

  it('trims long names a page could have put there', () => {
    const s = sanitize({ watchlist: [{ mint: BONK, symbol: 'X'.repeat(50), name: 'Y'.repeat(100) }] });
    expect(s.watchlist[0].symbol).toHaveLength(12);
    expect(s.watchlist[0].name).toHaveLength(40);
  });
});

describe('watchlist', () => {
  it('adds new pets on top, without duplicates, and caps the list', () => {
    let list = watch([], { mint: BONK, symbol: 'BONK', name: 'Ember' });
    list = watch(list, { mint: WIF, symbol: 'WIF', name: 'Mochi' });
    expect(list.map((w) => w.mint)).toEqual([WIF, BONK]);
    list = watch(list, { mint: BONK, symbol: '', name: 'Ember 2' });
    expect(list).toHaveLength(2);
    expect(list[1]).toEqual({ mint: BONK, symbol: 'BONK', name: 'Ember 2' });
    expect(isWatched(list, BONK)).toBe(true);
    expect(unwatch(list, BONK).map((w) => w.mint)).toEqual([WIF]);
    expect(watch(list, { mint: 'bad', symbol: '', name: '' })).toBe(list);
  });

  it('never grows past the cap', () => {
    const many = Array.from({ length: MAX_WATCH }, () => ({ mint: WIF, symbol: 'WIF', name: '' }));
    const list = sanitize({ watchlist: many }).watchlist;
    expect(list).toHaveLength(1);
    const full = Array.from({ length: MAX_WATCH }, (_, i) => ({ mint: i % 2 ? BONK : WIF, symbol: String(i), name: '' }));
    expect(watch(full, { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', name: '' })).toHaveLength(MAX_WATCH);
  });
});

describe('storage', () => {
  it('loads defaults from an empty area and saves changes', async () => {
    const a = area();
    expect(await loadSettings(a)).toEqual(defaults());
    const next = await updateSettings((s) => ({ ...s, sites: { ...s.sites, x: false } }), a);
    expect(next.sites.x).toBe(false);
    expect((a.data[SETTINGS_KEY] as { sites: { x: boolean } }).sites.x).toBe(false);
    expect((await loadSettings(a)).sites.x).toBe(false);
  });

  it('falls back to defaults when storage fails', async () => {
    const broken = { ...area(), get: async () => Promise.reject(new Error('quota')) };
    expect(await loadSettings(broken)).toEqual(defaults());
  });
});
