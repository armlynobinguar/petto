import { useCallback, useEffect, useState } from 'react';
import { MOCK_HOT_EGGS, MOCK_SOL_CHANGE, MOCK_TOKENS } from '../data/mock';
import { makePet, type Pet, type TokenMarket } from '../pet/engine';
import { adoptedName, getAdoptions } from './adoptions';
import { getHolders, getNewPools, getSolChange24h, getToken, getTokens, getTrendingPools } from './coingecko';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export interface AsyncState<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | undefined;
  /** True when the result came from built-in sample data. */
  demo: boolean;
  reload: () => void;
}

/**
 * Runs a live loader; if it fails (no key, rate limit, network) and a fallback
 * is given, shows sample data instead so demos never dead-end.
 */
export function useLive<T>(load: () => Promise<T>, fallback: (() => T) | undefined, deps: unknown[]): AsyncState<T> {
  const [state, setState] = useState<Omit<AsyncState<T>, 'reload'>>({ data: undefined, loading: true, error: undefined, demo: false });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    const run = USE_MOCK && fallback ? Promise.reject(new Error('mock mode')) : load();
    run
      .then((data) => alive && setState({ data, loading: false, error: undefined, demo: false }))
      .catch((error: Error) => {
        if (!alive) return;
        if (fallback) setState({ data: fallback(), loading: false, error: undefined, demo: true });
        else setState({ data: undefined, loading: false, error, demo: false });
      });
    return () => {
      alive = false;
    };
  }, [...deps, tick]);

  return { ...state, reload };
}

const named = (t: TokenMarket) => makePet(t, adoptedName(t.address));
const mockPets = () => [...getAdoptions().map((a) => MOCK_HOT_EGGS.find((m) => m.address === a.address)).filter((t): t is TokenMarket => !!t), ...MOCK_TOKENS].map(named);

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

/** A single pet, with holder count when available. */
export function usePet(address: string | undefined) {
  return useLive<Pet>(
    async () => {
      if (!address) throw new Error('no address');
      const [token, holders] = await Promise.all([getToken(address), getHolders(address)]);
      return makePet({ ...token, holders: holders.count ?? token.holders, top10HolderPct: holders.top10Pct }, adoptedName(address));
    },
    () => {
      const t = [...MOCK_TOKENS, ...MOCK_HOT_EGGS].find((m) => m.address === address) ?? MOCK_TOKENS[0];
      return named(t);
    },
    [address],
  );
}

/** Trending + brand-new pools, deduped, as eggs ready to adopt. */
export function useHotEggs() {
  return useLive<TokenMarket[]>(
    async () => {
      const [trending, fresh] = await Promise.all([getTrendingPools(), getNewPools()]);
      const seen = new Set<string>();
      return [...fresh.slice(0, 6), ...trending]
        .filter((t) => (seen.has(t.address) ? false : (seen.add(t.address), true)))
        .slice(0, 12);
    },
    () => MOCK_HOT_EGGS,
    [],
  );
}

export function useSolChange() {
  return useLive<number>(getSolChange24h, () => MOCK_SOL_CHANGE, []);
}

/** Looks up any token address for the adopt/search flow. No fallback: unknown tokens get the error state. */
export function useTokenLookup(address: string | null) {
  return useLive<TokenMarket | null>(async () => (address ? getToken(address) : null), undefined, [address]);
}
