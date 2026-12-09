import { describe, expect, it } from 'vitest';
import type { PetSummary } from '../pet/summary';
import { cornerState, ERROR_RETRY_MS } from './corner';

const pet = { mint: 'x' } as PetSummary;

describe('cornerState', () => {
  it('shows the pet, stale or not', () => {
    expect(cornerState({ status: 'ok', pet }, 0)).toEqual({ kind: 'pet', pet, stale: false });
    expect(cornerState({ status: 'ok', pet, stale: true }, 0)).toEqual({ kind: 'pet', pet, stale: true });
  });

  it('shows nothing for an address that is not a pet', () => {
    expect(cornerState({ status: 'none' }, 0)).toEqual({ kind: 'hidden' });
  });

  it('naps through a rate limit and wakes just after it ends', () => {
    expect(cornerState({ status: 'busy', retryAt: 20_000 }, 0)).toEqual({ kind: 'napping', reason: 'busy', retryInMs: 20_500 });
    expect(cornerState({ status: 'busy', retryAt: 0 }, 10_000)).toMatchObject({ retryInMs: 1000 });
  });

  it('naps through an outage or an unreachable worker and tries again in a minute', () => {
    expect(cornerState({ status: 'error', message: 'down' }, 0)).toEqual({ kind: 'napping', reason: 'error', retryInMs: ERROR_RETRY_MS });
    expect(cornerState(null, 0)).toEqual({ kind: 'napping', reason: 'error', retryInMs: ERROR_RETRY_MS });
  });
});
