import { useEffect, useState } from 'react';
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

  useEffect(() => {
    if (!publicKey) {
      setMints(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    getWalletMints(connection, publicKey)
      .then((m) => alive && setMints(m))
      .catch((e: Error) => alive && (setError(e), setMints([])))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [connection, publicKey]);

  return { mints, loading, error, address: publicKey?.toBase58() ?? null };
}
