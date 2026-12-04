import { useCallback, useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { getCollectedPets, type CollectedPet } from './collection';
import { devnetConnection } from './devnet';

/** Fired after a successful mint so every list of collected pets reloads. */
export const COLLECTED_EVENT = 'petto:collected';

export function announceCollected() {
  window.dispatchEvent(new Event(COLLECTED_EVENT));
}

/**
 * Petto pet NFTs the connected wallet holds on devnet.
 * `pets` is null while no wallet is connected.
 */
export function useCollectedPets() {
  const { publicKey } = useWallet();
  const [pets, setPets] = useState<CollectedPet[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((a) => a + 1), []);

  useEffect(() => {
    window.addEventListener(COLLECTED_EVENT, reload);
    return () => window.removeEventListener(COLLECTED_EVENT, reload);
  }, [reload]);

  useEffect(() => {
    if (!publicKey) {
      setPets(null);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    getCollectedPets(devnetConnection(), publicKey)
      .then((p) => alive && setPets(p))
      .catch((e: Error) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [publicKey, attempt]);

  return { pets, loading, error, reload };
}
