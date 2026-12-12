import { useCallback, useEffect, useRef, useState } from 'react';
import { MOCK_HOT_EGGS, MOCK_SOL_CHANGE, MOCK_TOKENS } from '../data/mock';
import { makePet, poolAgeHours, type Pet, type TokenMarket } from '../pet/engine';
import { adoptedName, getAdoptions } from './adoptions';
import { buildHistory, sampleDailyCandles, type PetHistory } from '../pet/history';
import { getDailyCandles, getHolders, getHoldersChart, getNewPools, getOhlcv, getSolChange24h, getToken, getTokens, getTrendingPools } from './coingecko';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export interface AsyncState<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | undefined;
  /** True when the result came from built-in sample data. */
  demo: boolean;
  /** When the data was last loaded successfully. */
  updatedAt: number | undefined;
  reload: () => void;
}

export const REFRESH_MS = 60_000;

/**
 * Runs a live loader; if it fails (no key, rate limit, network) and a fallback
 * is given, shows sample data instead so demos never dead-end.
 *
 * Live data refreshes quietly every `refreshMs` while the tab is visible, and
 * catches up as soon as the tab comes back. A failed quiet refresh keeps the
 * data already on screen.
 */
export function useLive<T>(load: () => Promise<T>, fallback: (() => T) | undefined, deps: unknown[], refreshMs: number | null = REFRESH_MS): AsyncState<T> {
  const [state, setState] = useState<Omit<AsyncState<T>, 'reload'>>({ data: undefined, loading: true, error: undefined, demo: false, updatedAt: undefined });
  const [tick, setTick] = useState({ n: 0, quiet: false });
  const reload = useCallback(() => setTick((t) => ({ n: t.n + 1, quiet: false })), []);
  // Callers pass fresh closures each render; read the latest through refs and
  // let `deps` (the inputs the caller declares) decide when to reload.
  const loadRef = useRef(load);
  const fallbackRef = useRef(fallback);
  loadRef.current = load;
  fallbackRef.current = fallback;

  useEffect(() => {
    let alive = true;
    const fb = fallbackRef.current;
    if (!tick.quiet) setState((s) => ({ ...s, loading: true, error: undefined }));
    const run = USE_MOCK && fb ? Promise.reject(new Error('mock mode')) : loadRef.current();
    run
      .then((data) => alive && setState({ data, loading: false, error: undefined, demo: false, updatedAt: Date.now() }))
      .catch((error: Error) => {
        if (!alive) return;
        if (tick.quiet) return setState((s) => ({ ...s, loading: false }));
        if (fb) setState({ data: fb(), loading: false, error: undefined, demo: true, updatedAt: undefined });
        else setState({ data: undefined, loading: false, error, demo: false, updatedAt: undefined });
      });
    return () => {
      alive = false;
    };
    // `deps` is the caller's dependency list for `load`, so it can't be checked statically.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  // Quiet background refresh; skipped in sample-data mode.
  const live = !state.demo && !USE_MOCK && refreshMs != null;
  const updatedAt = state.updatedAt;
  useEffect(() => {
    if (!live) return;
    const quiet = () => setTick((t) => ({ n: t.n + 1, quiet: true }));
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') quiet();
    }, refreshMs);
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (!updatedAt || Date.now() - updatedAt > refreshMs)) quiet();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [live, refreshMs, updatedAt]);

  return { ...state, reload };
}

const named = (t: TokenMarket) => makePet(t, adoptedName(t.address));
const mockPets = () =>
  [
    ...getAdoptions()
      .map((a) => MOCK_HOT_EGGS.find((m) => m.address === a.address))
      .filter((t): t is TokenMarket => !!t),
    ...MOCK_TOKENS,
  ].map(named);

/**
 * Pets for the connected wallet's mints plus anything adopted on this device.
 * With no wallet: adopted pets live, else the sample zoo.
 */
export function useZoo(mints: string[] | null) {
  const adopted = getAdoptions().map((a) => a.address);
  const key = `${mints?.join(',') ?? 'demo'}|${adopted.join(',')}`;
  return useLive<Pet[]>(
    async () => {
      const all = [...new Set([...adopted, ...(mints ?? [])])];
      if (!mints && adopted.length === 0) throw new Error('no wallet');
      if (all.length === 0) return [];
      const tokens = await getTokens(all);
      return tokens.filter((t) => t.liquidityUsd > 0 || t.volume24h > 0).map(named);
    },
    // No wallet connected → show the sample zoo. A connected wallet never falls back to fake pets.
    mints ? undefined : mockPets,
    [key],
  );
}

/**
 * The fallback for a pet page: only the sample pets have one. Any other address that fails to load
 * shows an error, never a stand-in pet with made-up numbers under the wrong name.
 */
export function samplePet(address: string | undefined): (() => Pet) | undefined {
  const t = [...MOCK_TOKENS, ...MOCK_HOT_EGGS].find((m) => m.address === address);
  return t ? () => named(t) : undefined;
}

/** A single pet, with holder count when available. */
export function usePet(address: string | undefined) {
  return useLive<Pet>(
    async () => {
      if (!address) throw new Error('no address');
      const [token, holders] = await Promise.all([getToken(address), getHolders(address)]);
      return makePet({ ...token, holders: holders.count ?? token.holders, top10HolderPct: holders.top10Pct }, adoptedName(address));
    },
    samplePet(address),
    [address],
  );
}

export type EggList = 'trending' | 'new';

/**
 * One egg per token: a token trending in two pools (PUNCH/SOL and PUNCH/USDC) comes back twice from
 * CoinGecko. Keeps the first, which is the higher-ranked pool.
 */
export function uniqueTokens(tokens: TokenMarket[]): TokenMarket[] {
  const seen = new Set<string>();
  return tokens.filter((t) => !seen.has(t.address) && Boolean(seen.add(t.address)));
}

/** Brand-new pools (under 12h old) in the sample data stand in for the live new-pools list. */
const sampleEggs = (list: EggList) => MOCK_HOT_EGGS.filter((t) => poolAgeHours(t) < 12 === (list === 'new'));

/** Eggs ready to adopt: trending pools or brand-new pools. */
export function useHotEggs(list: EggList) {
  return useLive<TokenMarket[]>(
    async () => (list === 'new' ? getNewPools() : getTrendingPools()).then((t) => uniqueTokens(t).slice(0, 12)),
    () => sampleEggs(list),
    [list],
  );
}

export function useSolChange() {
  return useLive<number>(getSolChange24h, () => MOCK_SOL_CHANGE, []);
}

export interface Candle {
  t: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/** Smooth fake candles for sample pets, ending at the token's price and matching its 24h move. */
export function sampleCandles(t: TokenMarket, hours = 24): Candle[] {
  const start = t.priceUsd / (1 + t.change24h / 100);
  const now = Math.floor(Date.now() / 36e5) * 3600;
  return Array.from({ length: hours }, (_, i) => {
    const p = i / (hours - 1);
    const wobble = Math.sin(i * 1.7 + t.symbol.length) * 0.02;
    const close = start + (t.priceUsd - start) * p + start * wobble;
    return { t: now - (hours - 1 - i) * 3600, open: close, high: close * 1.01, low: close * 0.99, close, volume: t.volume24h / hours };
  });
}

/** Hourly candles for a pet's main pool, oldest first. */
export function useCandles(token: TokenMarket | undefined, hours = 24) {
  return useLive<Candle[]>(
    async () => {
      if (!token?.poolAddress) throw new Error('no pool');
      const rows = await getOhlcv(token.poolAddress, hours);
      return rows.map(([t, open, high, low, close, volume]) => ({ t, open, high, low, close, volume }));
    },
    token ? () => sampleCandles(token, hours) : undefined,
    [token?.poolAddress, hours],
    5 * 60_000,
  );
}

/** Looks up any token address for the adopt/search flow. No fallback: unknown tokens get the error state. */
export function useTokenLookup(address: string | null) {
  return useLive<TokenMarket | null>(async () => (address ? getToken(address) : null), undefined, [address], null);
}

/** Live pets for a list of token mints (e.g. collected NFTs), in one batched call. No sample fallback. */
export function usePetsFor(mints: string[] | null) {
  const unique = [...new Set(mints ?? [])];
  return useLive<Pet[]>(async () => (unique.length ? (await getTokens(unique)).map(named) : []), undefined, [unique.join(',')]);
}

/**
 * A pet's last 30 days: daily candles for its main pool and the token's holder chart, in parallel.
 * Sample pets (and pets without a pool) remember a made-up month, flagged as sample.
 */
export function usePetHistory(pet: Pet | undefined, sample: boolean) {
  const pool = sample ? undefined : pet?.token.poolAddress;
  return useLive<PetHistory>(
    async () => {
      if (!pet || !pool) throw new Error('no pool');
      const [candles, holders] = await Promise.all([getDailyCandles(pool, 30), getHoldersChart(pet.token.address, 30)]);
      return buildHistory(pet, candles, holders);
    },
    pet ? () => buildHistory(pet, sampleDailyCandles(pet), [], true) : undefined,
    [pet?.token.address, pool],
    10 * 60_000,
  );
}
