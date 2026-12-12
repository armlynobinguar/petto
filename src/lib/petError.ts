import { CoinGeckoError } from './coingecko';

const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export interface PetErrorCopy {
  title: string;
  body: string;
  /** Worth a "Try again" button: only when the problem might clear up on its own. */
  retry: boolean;
}

/**
 * What to say when a pet page can't load, by cause: an address that can't be a Solana mint,
 * a token CoinGecko doesn't track, or market data that is busy or down.
 */
export function petErrorCopy(address: string | undefined, error: unknown): PetErrorCopy {
  if (!address || !MINT.test(address)) {
    return {
      title: "That isn't a token address",
      body: 'Solana token addresses are 32 to 44 letters and numbers. Paste the mint again, or a pump.fun, Solscan or Birdeye link.',
      retry: false,
    };
  }
  const status = error instanceof CoinGeckoError ? error.status : null;
  if (status === 404) {
    return {
      title: "We couldn't find this pet",
      body: "CoinGecko doesn't track this token on Solana yet. Brand-new tokens show up once they have a trading pool.",
      retry: false,
    };
  }
  return {
    title: 'This pet is napping',
    body:
      status === 429
        ? 'Market data is busy right now. Give it a few seconds and try again.'
        : "We couldn't reach market data just now. Check your connection and try again.",
    retry: true,
  };
}
