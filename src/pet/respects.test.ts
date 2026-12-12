import { describe, expect, it } from 'vitest';
import { loadRespects, payRespects, RESPECTS_KEY, type RespectStore } from './respects';

function memory(init: Record<string, string> = {}): RespectStore & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
}

describe('respects', () => {
  it('starts empty', () => {
    expect(loadRespects(memory())).toEqual([]);
  });

  it('remembers a grave once, however many times it is paid', () => {
    const s = memory();
    payRespects('Biscuit', s);
    payRespects('Biscuit', s);
    expect(payRespects('Ember', s)).toEqual(['Biscuit', 'Ember']);
    expect(loadRespects(s)).toEqual(['Biscuit', 'Ember']);
  });

  it('ignores junk in storage', () => {
    expect(loadRespects(memory({ [RESPECTS_KEY]: 'not json' }))).toEqual([]);
    expect(loadRespects(memory({ [RESPECTS_KEY]: '{"a":1}' }))).toEqual([]);
    expect(loadRespects(memory({ [RESPECTS_KEY]: '["Pixel", 3, null]' }))).toEqual(['Pixel']);
  });

  it('still counts the visit when storage refuses to write', () => {
    const s: RespectStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceeded');
      },
    };
    expect(payRespects('Cotton', s)).toEqual(['Cotton']);
  });
});
