import { useCallback, useEffect, useState } from 'react';
import { isDone, reset } from './flags';

/** Pages where a first-time visitor sees the walkthrough. Shared pet links go straight to the pet. */
export const TOUR_PAGES = ['/', '/zoo', '/adopt'];

/** Wait a beat after the page appears, so the tour doesn't cover the first paint. */
const DELAY_MS = 700;

export function shouldAutoStart(pathname: string, seen: boolean): boolean {
  return !seen && TOUR_PAGES.includes(pathname);
}

/** Whether the walkthrough is open, opening it once for new visitors. */
export function useTour(pathname: string) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!shouldAutoStart(pathname, isDone('tour'))) return;
    const t = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, [pathname]);
  const replay = useCallback(() => {
    reset('tour');
    setOpen(true);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  return { open, replay, close };
}
