import { describe, expect, it } from 'vitest';
import { isSolanaAddress } from '../nft/address';
import { DEFAULT_TIP_JAR, tipJar } from './jar';

describe('tipJar', () => {
  it('has a valid default', () => {
    expect(isSolanaAddress(DEFAULT_TIP_JAR)).toBe(true);
    expect(tipJar()).toBe(DEFAULT_TIP_JAR);
  });

  it('uses PETTO_TIP_JAR when it is an address', () => {
    const other = 'So11111111111111111111111111111111111111112';
    expect(tipJar({ PETTO_TIP_JAR: ` ${other} ` })).toBe(other);
  });

  it('falls back when PETTO_TIP_JAR is empty or not an address', () => {
    expect(tipJar({ PETTO_TIP_JAR: '' })).toBe(DEFAULT_TIP_JAR);
    expect(tipJar({ PETTO_TIP_JAR: 'my-wallet' })).toBe(DEFAULT_TIP_JAR);
  });
});
