/**
 * The toolbar popup: the pets you watch, live, a box to watch another, and
 * switches for each site and for badges and the corner pet.
 */
import { isSolanaAddress } from '../../src/nft/address';
import { ORIGIN } from './config';
import { ask } from './messages';
import type { Lookup } from './pet/client';
import { loadSettings, unwatch, updateSettings, watch, type Settings } from './settings';
import { SITES, type SiteId } from './sites';
import { toDom, type El } from './ui/h';
import { emptyRow, toggleRow, watchRow } from './ui/popup-views';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

let settings: Settings;
const lookups = new Map<string, Lookup | null>();

function render(list: HTMLElement, rows: El[]) {
  list.replaceChildren(...rows.map((r) => toDom(r)!));
}

function renderPets() {
  const items = settings.watchlist;
  render($('pets'), items.length ? items.map((w) => watchRow(w, lookups.has(w.mint) ? lookups.get(w.mint) : undefined, ORIGIN)) : [emptyRow()]);
}

async function refreshPets() {
  renderPets();
  await Promise.all(
    settings.watchlist.map(async (w) => {
      const r = await ask({ type: 'pet', mint: w.mint });
      lookups.set(w.mint, r);
      // Keep names current, so the list reads well even before it loads next time.
      if (r?.status === 'ok' && (r.pet.symbol !== w.symbol || r.pet.name !== w.name)) {
        settings = await updateSettings((s) => ({ ...s, watchlist: watch(s.watchlist, { mint: w.mint, symbol: r.pet.symbol, name: r.pet.name }) }));
      }
      renderPets();
    }),
  );
}

async function addMint(e: Event) {
  e.preventDefault();
  const input = $<HTMLInputElement>('mint');
  const status = $('add-status');
  const mint = input.value.trim();
  if (!isSolanaAddress(mint)) {
    status.textContent = "That isn't a Solana token mint.";
    return;
  }
  status.textContent = 'Waking it up…';
  const r = await ask({ type: 'pet', mint });
  if (r?.status === 'none') {
    status.textContent = 'Petto has no market data for that token.';
    return;
  }
  lookups.set(mint, r);
  const pet = r?.status === 'ok' ? r.pet : null;
  settings = await updateSettings((s) => ({ ...s, watchlist: watch(s.watchlist, { mint, symbol: pet?.symbol ?? '', name: pet?.name ?? '' }) }));
  input.value = '';
  status.textContent = pet ? `Now watching ${pet.name}.` : "Watching it. Petto couldn't check on it right now.";
  renderPets();
}

async function removeMint(e: Event) {
  const mint = (e.target as Element).closest('[data-remove]')?.getAttribute('data-remove');
  if (!mint) return;
  settings = await updateSettings((s) => ({ ...s, watchlist: unwatch(s.watchlist, mint) }));
  renderPets();
}

function renderToggles() {
  render(
    $('sites'),
    SITES.map((s) => toggleRow(`site:${s.id}`, s.name, settings.sites[s.id])),
  );
  render($('features'), [
    toggleRow('badges', 'Pets next to mints and $TICKERs', settings.badges),
    toggleRow('cornerPet', "A pet in the corner of a token's page", settings.cornerPet),
  ]);
}

/** Applies a switch. Open tabs pick it up straight away through storage. */
async function toggle(e: Event) {
  const input = e.target as HTMLInputElement;
  const id = input.getAttribute('data-toggle');
  if (!id) return;
  const on = input.checked;
  settings = await updateSettings((s) => {
    if (id.startsWith('site:')) return { ...s, sites: { ...s.sites, [id.slice(5) as SiteId]: on } };
    if (id === 'badges' || id === 'cornerPet') return { ...s, [id]: on };
    return s;
  });
}

async function main() {
  settings = await loadSettings();
  $<HTMLAnchorElement>('home').href = ORIGIN;
  $('add').addEventListener('submit', (e) => void addMint(e));
  $('pets').addEventListener('click', (e) => void removeMint(e));
  for (const id of ['sites', 'features']) $(id).addEventListener('change', (e) => void toggle(e));
  renderToggles();
  await refreshPets();
}

void main();
