import { useCallback, useEffect, useState } from 'react';
import { fetchFanWall, FANS_EVENT } from './client';
import type { FanWall } from './feed';

/** Tells every fan wall on the page to reload, after a cheer or tip lands. */
export function announceFans() {
  window.dispatchEvent(new Event(FANS_EVENT));
}

export type FanWallState = ReturnType<typeof useFanWall>;

/**
 * A pet's fan wall, reloaded whenever an action lands in this tab. Off for
 * sample pets: their mints aren't real, so nobody can have cheered them.
 */
export function useFanWall(mint: string | undefined, enabled = true) {
  const [wall, setWall] = useState<(FanWall & { jar: string }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  const reload = useCallback(() => setAttempt((a) => a + 1), []);

  useEffect(() => {
    window.addEventListener(FANS_EVENT, reload);
    return () => window.removeEventListener(FANS_EVENT, reload);
  }, [reload]);

  useEffect(() => {
    if (!mint || !enabled) {
      setWall(null);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    fetchFanWall(mint)
      .then((w) => alive && setWall(w))
      .catch((e: Error) => alive && setError(e))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [mint, enabled, attempt]);

  return { wall, loading, error, reload };
}
