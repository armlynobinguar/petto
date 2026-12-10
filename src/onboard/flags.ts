/**
 * Small first-run flags kept in localStorage: whether the visitor has seen
 * the walkthrough, which nudges they closed, how many visits they've made.
 * Every read and write survives storage being blocked (private mode, embedded
 * browsers): Petto then behaves as if it were the first visit, but never crashes.
 */

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const PREFIX = 'petto.onboard:';

export type Flag = 'tour' | 'install' | 'extension';

function store(s?: KeyValueStore): KeyValueStore | null {
  if (s) return s;
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

function read(key: string, s?: KeyValueStore): string | null {
  try {
    return store(s)?.getItem(PREFIX + key) ?? null;
  } catch {
    return null;
  }
}

function write(key: string, value: string | null, s?: KeyValueStore) {
  try {
    const st = store(s);
    if (!st) return;
    if (value === null) st.removeItem(PREFIX + key);
    else st.setItem(PREFIX + key, value);
  } catch {
    // Blocked or full storage: the flag just won't stick.
  }
}

/** True once the visitor finished or skipped `flag`. */
export function isDone(flag: Flag, s?: KeyValueStore): boolean {
  return read(flag, s) !== null;
}

/** Remembers that `flag` is done, with when it happened. */
export function markDone(flag: Flag, now = Date.now(), s?: KeyValueStore) {
  write(flag, String(now), s);
}

/** Forgets `flag`, so it shows again (the "replay the tour" link). */
export function reset(flag: Flag, s?: KeyValueStore) {
  write(flag, null, s);
}

/** When `flag` was marked done, or null. */
export function doneAt(flag: Flag, s?: KeyValueStore): number | null {
  const v = Number(read(flag, s));
  return Number.isFinite(v) && v > 0 ? v : null;
}
