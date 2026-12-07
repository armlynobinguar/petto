import { describe, expect, it } from 'vitest';
import { blinkUrl, solanaActionUrl } from './links';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('Blink links', () => {
  it('names the action with the solana-action scheme', () => {
    expect(solanaActionUrl('https://playpetto.xyz', BONK)).toBe(`solana-action:https://playpetto.xyz/api/actions/pet/${BONK}`);
  });

  it('opens the pet on dial.to on devnet', () => {
    const url = new URL(blinkUrl('https://playpetto.xyz/', BONK));
    expect(url.origin).toBe('https://dial.to');
    expect(url.searchParams.get('action')).toBe(`solana-action:https://playpetto.xyz/api/actions/pet/${BONK}`);
    expect(url.searchParams.get('cluster')).toBe('devnet');
  });
});
