import { describe, expect, it } from 'vitest';
import { shouldAutoStart } from './useTour';

describe('shouldAutoStart', () => {
  it('opens for new visitors on the home, zoo and adopt pages', () => {
    for (const p of ['/', '/zoo', '/adopt']) expect(shouldAutoStart(p, false)).toBe(true);
  });

  it('never opens twice', () => {
    expect(shouldAutoStart('/', true)).toBe(false);
  });

  it('lets a shared pet link show its pet first', () => {
    expect(shouldAutoStart('/pet/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', false)).toBe(false);
    expect(shouldAutoStart('/season', false)).toBe(false);
  });
});
