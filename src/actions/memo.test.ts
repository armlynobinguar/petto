import { Keypair } from '@solana/web3.js';
import { describe, expect, it } from 'vitest';
import { encodeMemo, MEMO_PROGRAM_ID, memoInstruction, parseMemo } from './memo';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

describe('Petto memos', () => {
  it('encodes the kind and the mint', () => {
    expect(encodeMemo({ kind: 'tip', mint: BONK })).toBe(`petto:1:tip:${BONK}`);
  });

  it('reads back what it wrote, bare or as an RPC reports it', () => {
    for (const kind of ['cheer', 'tip', 'collect'] as const) {
      const text = encodeMemo({ kind, mint: BONK });
      expect(parseMemo(text)).toEqual({ kind, mint: BONK });
      expect(parseMemo(`[${text.length}] ${text}`)).toEqual({ kind, mint: BONK });
    }
  });

  it('finds the Petto memo among several', () => {
    expect(parseMemo(`[5] hello; [52] petto:1:cheer:${BONK}`)).toEqual({ kind: 'cheer', mint: BONK });
  });

  it('ignores other memos, unknown kinds, bad mints and extra fields', () => {
    expect(parseMemo(null)).toBeNull();
    expect(parseMemo('')).toBeNull();
    expect(parseMemo('[11] hello world')).toBeNull();
    expect(parseMemo(`petto:1:rug:${BONK}`)).toBeNull();
    expect(parseMemo('petto:1:tip:not-a-mint')).toBeNull();
    expect(parseMemo(`petto:1:tip:${BONK}:9999`)).toBeNull();
    expect(parseMemo(`petto:2:tip:${BONK}`)).toBeNull();
  });

  it('builds a memo instruction signed by the fan', () => {
    const fan = Keypair.generate().publicKey;
    const ix = memoInstruction({ kind: 'cheer', mint: BONK }, fan);
    expect(ix.programId.equals(MEMO_PROGRAM_ID)).toBe(true);
    expect(ix.keys).toEqual([{ pubkey: fan, isSigner: true, isWritable: false }]);
    expect(ix.data.toString('utf8')).toBe(`petto:1:cheer:${BONK}`);
  });
});
