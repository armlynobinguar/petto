/**
 * Petto's content script. Runs only on the sites in the manifest, and only
 * while the site is switched on in the popup. It reads token mints and
 * $TICKERs from the page, asks the service worker for their pets, and adds a
 * badge, a card and (on token pages) a corner pet. Nothing about the page is
 * sent anywhere except the mints themselves.
 */
import { Badges } from './content/badges';
import { Corner } from './content/corner';
import { Overlay } from './content/overlay';
import { PagePets } from './content/pets';
import type { PetSummary } from './pet/summary';
import { TickerBook } from './resolve/book';
import { isWatched, loadSettings, sanitize, SETTINGS_KEY, unwatch, updateSettings, watch, type Settings } from './settings';
import { siteFor } from './sites';
import { loadFonts } from './ui/fonts';
import { cardView } from './ui/views';

const SCAN_DEBOUNCE_MS = 400;
const NAV_POLL_MS = 1000;

async function main() {
  const site = siteFor(location.href);
  if (!site) return;
  let settings: Settings = await loadSettings();

  const book = new TickerBook().add('watchlist', settings.watchlist);
  const pets = new PagePets(book);
  let open: { pet: PetSummary; stale: boolean } | null = null;

  const overlay = new Overlay(document, (action) => {
    if (action === 'watch' && open) void toggleWatch(open.pet);
    else if (action === 'open') openCornerCard();
    else if (action === 'close') corner.close();
    else if (action === 'retry') void corner.update(true);
  });

  const showCard = (anchor: Element, pet: PetSummary, stale: boolean) => {
    open = { pet, stale };
    overlay.showCard(anchor, () => open && cardView(open.pet, { watched: isWatched(settings.watchlist, open.pet.mint), stale: open.stale }));
  };

  const badges = new Badges(document, pets, {
    hover: showCard,
    open: (host, pet, stale) => (overlay.cardAnchor === host ? overlay.hideCard() : showCard(host, pet, stale)),
    leave: () => overlay.hideSoon(),
  });

  const siteOn = () => settings.sites[site.id];
  const corner = new Corner(overlay, pets, () => siteOn() && settings.cornerPet);

  function openCornerCard() {
    const anchor = overlay.cornerAnchor;
    const current = corner.pet;
    if (!anchor || !current) return;
    if (overlay.cardAnchor === anchor) return overlay.hideCard();
    showCard(anchor, current.pet, current.stale);
  }

  async function toggleWatch(pet: PetSummary) {
    settings = await updateSettings((s) => ({
      ...s,
      watchlist: isWatched(s.watchlist, pet.mint) ? unwatch(s.watchlist, pet.mint) : watch(s.watchlist, { mint: pet.mint, symbol: pet.symbol, name: pet.name }),
    }));
    overlay.refresh();
  }

  // Feeds like X keep adding posts: scan what was added, a little after it settles.
  let pending: Node[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'characterData') pending.push(r.target);
      else for (const n of r.addedNodes) if (!(n instanceof Element && n.tagName.startsWith('PETTO-'))) pending.push(n);
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      const nodes = pending;
      pending = [];
      for (const n of nodes) if (n.isConnected) badges.scan(n);
    }, SCAN_DEBOUNCE_MS);
  });

  const badgesOn = () => siteOn() && settings.badges;
  function start() {
    if (!badgesOn()) return;
    loadFonts();
    badges.scan(document.body);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function stop() {
    observer.disconnect();
    clearTimeout(timer);
    pending = [];
    badges.clear();
    overlay.hideCard();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync' || !(SETTINGS_KEY in changes)) return;
    const wasOn = badgesOn();
    settings = sanitize(changes[SETTINGS_KEY].newValue);
    book.replace('watchlist', settings.watchlist);
    if (wasOn && !badgesOn()) stop();
    if (!wasOn && badgesOn()) start();
    void corner.update();
    overlay.refresh();
  });

  start();
  if (siteOn() && settings.cornerPet) loadFonts();
  corner.check(location.href);
  setInterval(() => corner.check(location.href), NAV_POLL_MS);
}

void main();
