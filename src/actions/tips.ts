/**
 * Tip amounts. Tips are devnet SOL for now, so the limits only stop typos
 * and silly numbers, but they are checked the same way real money would be:
 * as decimal text turned into whole lamports, never through floating point.
 */
export const LAMPORTS_PER_SOL = 1_000_000_000;

/** Buttons a Blink shows; a custom amount is offered as well. */
export const TIP_PRESETS = ['0.01', '0.05', '0.1'] as const;

export const MIN_TIP_SOL = 0.001;
export const MAX_TIP_SOL = 5;

export class TipAmountError extends Error {}

/** "0.05" → 50_000_000. Accepts up to nine decimals; anything else throws TipAmountError. */
export function parseTipSol(input: unknown): number {
  const text = typeof input === 'string' ? input.trim() : typeof input === 'number' ? String(input) : '';
  const m = /^(\d*)(?:\.(\d*))?$/.exec(text);
  if (!text || !m || (!m[1] && !m[2])) throw new TipAmountError('Enter a tip in SOL, like 0.05.');
  const [, whole = '', frac = ''] = m;
  if (frac.length > 9) throw new TipAmountError('A tip can have at most 9 decimals.');
  const lamports = Number(whole || '0') * LAMPORTS_PER_SOL + Number(frac.padEnd(9, '0') || '0');
  if (lamports < MIN_TIP_SOL * LAMPORTS_PER_SOL) throw new TipAmountError(`The smallest tip is ${MIN_TIP_SOL} SOL.`);
  if (lamports > MAX_TIP_SOL * LAMPORTS_PER_SOL) throw new TipAmountError(`The biggest tip is ${MAX_TIP_SOL} SOL.`);
  return lamports;
}

/** 50_000_000 → "0.05 SOL", without trailing zeros. */
export function fmtSol(lamports: number): string {
  const sol = (lamports / LAMPORTS_PER_SOL).toFixed(9).replace(/\.?0+$/, '');
  return `${sol} SOL`;
}
