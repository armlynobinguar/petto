import { useCallback, useEffect, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { getWalletMints } from '../lib/solana';

/**
 * Token mints held by the connected wallet.
 * `null` while no wallet is connected; `[]` for a wallet with no tokens.
 */
export function useWalletMints() {
  const { connection } = useConnection();
  const { publicKey } = useWallet();
  const [mints, setMints] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((a) => a + 1), []);

  useEffect(() => {
    if (!publicKey) {
      setMints(null);
      setError(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    getWalletMints(connection, publicKey)
      .then((m) => alive && setMints(m))
      // Keep `mints` unset on failure so the page shows an error, not an empty zoo.
      .catch((e: Error) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [connection, publicKey, attempt]);

  return { mints: error ? null : mints, loading, error, reload, connected: !!publicKey, address: publicKey?.toBase58() ?? null };
}
