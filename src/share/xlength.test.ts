import { describe, expect, it } from 'vitest';
import { X_MAX_LENGTH, xLength, xRemaining } from './xlength';

describe('xLength', () => {
  it('counts plain Latin text one per character', () => {
    expect(xLength('My $BONK pet is thriving!')).toBe(25);
    expect(xLength('')).toBe(0);
  });

  it('counts curly quotes and dashes as one, but an ellipsis as two', () => {
    expect(xLength('“hi” — …')).toBe(9);
  });

  it('counts every link as 23, whatever its length', () => {
    expect(xLength('https://playpetto.xyz/s/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263')).toBe(23);
    expect(xLength('see https://a.co and http://b.io/x')).toBe(4 + 23 + 5 + 23);
  });

  it('counts an emoji as two, including joined and flagged ones', () => {
    expect(xLength('🚀')).toBe(2);
    expect(xLength('👩‍🚀')).toBe(2);
    expect(xLength('🇵🇭')).toBe(2);
    expect(xLength('❤️')).toBe(2);
    expect(xLength('up 🚀🚀')).toBe(3 + 4);
  });

  it('counts CJK characters as two', () => {
    expect(xLength('猫')).toBe(2);
    expect(xLength('ペット')).toBe(6);
  });
});

describe('xRemaining', () => {
  it('goes negative past the limit', () => {
    expect(xRemaining('a'.repeat(X_MAX_LENGTH))).toBe(0);
    expect(xRemaining('a'.repeat(X_MAX_LENGTH + 3))).toBe(-3);
  });
});
