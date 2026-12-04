import { describe, expect, it } from 'vitest';
import { base58Decode, isSolanaAddress } from './address';

describe('isSolanaAddress', () => {
  it.each([
    'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
    'So11111111111111111111111111111111111111112', // wSOL
    '11111111111111111111111111111111', // System Program (all zeros)
    'CoREENxT6tW1HoK8ypY1SxRMZTcVPm7R94rH4PZNhX7d', // Metaplex Core
  ])('accepts %s', (a) => expect(isSolanaAddress(a)).toBe(true));

  it.each([
    ['empty', ''],
    ['too short', 'DezXAZ8z7Pnrn'],
    ['too long', 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263DezX'],
    ['0 is not base58', 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB260'],
    ['l is not base58', 'lezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'],
    ['path traversal', '../../../../../../../../../../../../../../'],
    ['decodes to 33 bytes', 'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz'],
  ])('rejects %s', (_, a) => expect(isSolanaAddress(a)).toBe(false));

  it('rejects non-strings', () => {
    expect(isSolanaAddress(undefined)).toBe(false);
    expect(isSolanaAddress(42)).toBe(false);
  });
});

describe('base58Decode', () => {
  it('keeps leading zero bytes', () => {
    expect([...base58Decode('112')!]).toEqual([0, 0, 1]);
  });
  it('returns null for invalid characters', () => {
    expect(base58Decode('0OIl')).toBeNull();
  });
});
