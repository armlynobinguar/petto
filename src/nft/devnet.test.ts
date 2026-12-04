import { afterEach, describe, expect, it, vi } from 'vitest';
import { explorerAddress, explorerTx, metadataOrigin } from './devnet';

afterEach(() => vi.unstubAllEnvs());

describe('metadataOrigin', () => {
  it('uses the deployment it runs on, previews included', () => {
    expect(metadataOrigin({ origin: 'https://playpetto.xyz', hostname: 'playpetto.xyz' })).toBe('https://playpetto.xyz');
    expect(metadataOrigin({ origin: 'https://petto-git-x.vercel.app', hostname: 'petto-git-x.vercel.app' })).toBe('https://petto-git-x.vercel.app');
  });

  it('never writes localhost into an NFT', () => {
    expect(metadataOrigin({ origin: 'http://localhost:5173', hostname: 'localhost' })).toBe('https://playpetto.xyz');
    expect(metadataOrigin({ origin: 'http://127.0.0.1:5173', hostname: '127.0.0.1' })).toBe('https://playpetto.xyz');
  });

  it('can be overridden', () => {
    vi.stubEnv('VITE_METADATA_ORIGIN', 'https://staging.playpetto.xyz/');
    expect(metadataOrigin({ origin: 'http://localhost:5173', hostname: 'localhost' })).toBe('https://staging.playpetto.xyz');
  });
});

describe('explorer links', () => {
  it('always point at devnet', () => {
    expect(explorerAddress('abc')).toBe('https://explorer.solana.com/address/abc?cluster=devnet');
    expect(explorerTx('sig')).toBe('https://explorer.solana.com/tx/sig?cluster=devnet');
  });
});
