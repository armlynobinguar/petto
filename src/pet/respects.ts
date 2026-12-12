/**
 * Which graves this device has paid respects at, kept in localStorage so a visitor pays once per grave
 * and still sees it the next time. Blocked storage (private mode) just means nothing is remembered.
 */

export interface RespectStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const RESPECTS_KEY = 'petto.respects';

function store(s?: RespectStore): RespectStore | null {
  if (s) return s;
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadRespects(s?: RespectStore): string[] {
  try {
    const raw = JSON.parse(store(s)?.getItem(RESPECTS_KEY) ?? '[]');
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Add a grave, once. Returns the new list. */
export function payRespects(grave: string, s?: RespectStore): string[] {
  const paid = loadRespects(s);
  if (paid.includes(grave)) return paid;
  const next = [...paid, grave];
  try {
    store(s)?.setItem(RESPECTS_KEY, JSON.stringify(next));
  } catch {
    /* storage full or blocked: still counts for this visit */
  }
  return next;
}
