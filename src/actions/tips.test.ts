import { describe, expect, it } from 'vitest';
import { fmtSol, parseTipSol, TIP_PRESETS, TipAmountError } from './tips';

describe('parseTipSol', () => {
  it('turns decimal SOL into whole lamports', () => {
    expect(parseTipSol('0.05')).toBe(50_000_000);
    expect(parseTipSol('.1')).toBe(100_000_000);
    expect(parseTipSol('1')).toBe(1_000_000_000);
    expect(parseTipSol('1.')).toBe(1_000_000_000);
    expect(parseTipSol(' 0.123456789 ')).toBe(123_456_789);
    expect(parseTipSol(0.01)).toBe(10_000_000);
  });

  it('never rounds through floating point', () => {
    // 0.07 * 1e9 is 70000000.00000001 in floating point.
    expect(parseTipSol('0.07')).toBe(70_000_000);
    expect(parseTipSol('0.3')).toBe(300_000_000);
  });

  it('accepts every preset', () => {
    for (const p of TIP_PRESETS) expect(parseTipSol(p)).toBeGreaterThan(0);
  });

  it('refuses text, negatives, exponents and too many decimals', () => {
    for (const bad of ['', '.', 'abc', '-1', '1e3', '0x10', '1,5', '0.0000000001', null, undefined, {}]) {
      expect(() => parseTipSol(bad)).toThrow(TipAmountError);
    }
  });

  it('keeps tips between the limits', () => {
    expect(() => parseTipSol('0')).toThrow(/smallest/);
    expect(() => parseTipSol('0.0009')).toThrow(/smallest/);
    expect(parseTipSol('0.001')).toBe(1_000_000);
    expect(parseTipSol('5')).toBe(5_000_000_000);
    expect(() => parseTipSol('5.000000001')).toThrow(/biggest/);
  });
});

describe('fmtSol', () => {
  it('drops trailing zeros', () => {
    expect(fmtSol(50_000_000)).toBe('0.05 SOL');
    expect(fmtSol(1_000_000_000)).toBe('1 SOL');
    expect(fmtSol(123_456_789)).toBe('0.123456789 SOL');
    expect(fmtSol(0)).toBe('0 SOL');
  });
});
