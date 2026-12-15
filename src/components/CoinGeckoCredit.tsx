import { COINGECKO_URL } from '../lib/coingeckoCredit';

/** "Data by CoinGecko API", linked to CoinGecko. Use it wherever CoinGecko data is shown. */
export function CoinGeckoCredit() {
  return (
    <>
      Data by{' '}
      <a className="cg-credit" href={COINGECKO_URL} target="_blank" rel="noreferrer">
        CoinGecko API
      </a>
    </>
  );
}
