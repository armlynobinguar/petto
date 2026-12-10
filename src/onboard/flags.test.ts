import { describe, expect, it } from 'vitest';
import { doneAt, isDone, markDone, reset, type KeyValueStore } from './flags';

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

function broken(): KeyValueStore {
  const fail = () => {
    throw new Error('SecurityError');
  };
  return { getItem: fail, setItem: fail, removeItem: fail };
}

describe('onboarding flags', () => {
  it('starts with nothing done', () => {
    const s = memory();
    expect(isDone('tour', s)).toBe(false);
    expect(doneAt('tour', s)).toBeNull();
  });

  it('remembers a flag and when it was set', () => {
    const s = memory();
    markDone('tour', 1_700_000_000_000, s);
    expect(isDone('tour', s)).toBe(true);
    expect(doneAt('tour', s)).toBe(1_700_000_000_000);
    expect(isDone('install', s)).toBe(false);
  });

  it('namespaces its keys', () => {
    const s = memory();
    markDone('extension', 1, s);
    expect([...s.data.keys()]).toEqual(['petto.onboard:extension']);
  });

  it('can be reset', () => {
    const s = memory();
    markDone('tour', 5, s);
    reset('tour', s);
    expect(isDone('tour', s)).toBe(false);
  });

  it('treats blocked storage as a first visit without throwing', () => {
    const s = broken();
    expect(() => markDone('tour', 1, s)).not.toThrow();
    expect(isDone('tour', s)).toBe(false);
    expect(() => reset('tour', s)).not.toThrow();
  });

  it('works when there is no storage at all (server, tests)', () => {
    expect(isDone('tour')).toBe(false);
    expect(() => markDone('tour')).not.toThrow();
  });
});
