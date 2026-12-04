import { describe, expect, it } from 'vitest';
import { classifyMintError, MintError } from './errors';

const named = (name: string, message: string) => Object.assign(new Error(message), { name });

describe('classifyMintError', () => {
  it.each([
    [named('WalletSignTransactionError', 'User rejected the request.'), 'rejected'],
    [named('WalletSignTransactionError', 'Transaction cancelled'), 'rejected'],
    [{ code: 4001, message: 'whatever' }, 'rejected'],
    [{ error: { code: 4001 } }, 'rejected'],
    [new Error('Transaction simulation failed: Attempt to debit an account but found no record of a prior credit.'), 'insufficient-sol'],
    [Object.assign(new Error('Transaction failed'), { logs: ['Transfer: insufficient lamports 100, need 2246750'] }), 'insufficient-sol'],
    [new Error('failed to send transaction: Transaction simulation failed: Error processing Instruction 0: custom program error: 0x1'), 'insufficient-sol'],
    [new TypeError('Failed to fetch'), 'network'],
    [new Error('429 Too Many Requests'), 'network'],
    [new Error('Signature abc has expired: block height exceeded.'), 'network'],
    [named('WalletNotConnectedError', ''), 'no-wallet'],
    [new MintError('insufficient-sol', 'need more'), 'insufficient-sol'],
    [new Error('Something odd'), 'unknown'],
    [null, 'unknown'],
  ])('%o → %s', (e, kind) => expect(classifyMintError(e)).toBe(kind));

  it('prefers rejection over other words in the same message', () => {
    expect(classifyMintError(new Error('User rejected the request (network: devnet)'))).toBe('rejected');
  });

  it('does not read 0x10 as insufficient funds', () => {
    expect(classifyMintError(new Error('custom program error: 0x10'))).toBe('unknown');
  });
});
