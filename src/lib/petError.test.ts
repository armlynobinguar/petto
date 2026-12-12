import { describe, expect, it } from 'vitest';
import { CoinGeckoError } from './coingecko';
import { petErrorCopy } from './petError';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('petErrorCopy', () => {
  it("says when the address can't be a mint, with no retry", () => {
    for (const bad of [undefined, 'hello', 'BONK', `${BONK}0OIl`, '0x1234567890abcdef1234567890abcdef12345678']) {
      const c = petErrorCopy(bad, new Error('x'));
      expect(c.title).toBe("That isn't a token address");
      expect(c.retry).toBe(false);
    }
  });

  it("says CoinGecko doesn't track it on a 404", () => {
    const c = petErrorCopy(BONK, new CoinGeckoError(404, 'not found'));
    expect(c.title).toBe("We couldn't find this pet");
    expect(c.retry).toBe(false);
  });

  it('offers a retry when market data is busy', () => {
    const c = petErrorCopy(BONK, new CoinGeckoError(429, 'slow down'));
    expect(c.body).toMatch(/busy/);
    expect(c.retry).toBe(true);
  });

  it('offers a retry when the network or the server fails', () => {
    expect(petErrorCopy(BONK, new TypeError('Failed to fetch')).retry).toBe(true);
    expect(petErrorCopy(BONK, new CoinGeckoError(502, 'bad gateway')).body).toMatch(/connection/);
  });
});
