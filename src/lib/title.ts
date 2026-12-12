import { useEffect } from 'react';

/** The title on the landing page, and the tail of every other page's title. */
export const SITE_TITLE = 'Petto — Your token, alive.';

/** "Season 1 leaderboards · Petto", or the site title when there's nothing page-specific to say. */
export function pageTitle(part?: string | null): string {
  const p = part?.trim();
  return p ? `${p} · Petto` : SITE_TITLE;
}

/** A pet page's tab: "Ember ($BONK) is happy", so the tab itself says how the token is doing. */
export function petTitle(name: string, symbol: string, mood: string): string {
  return `${name} ($${symbol}) is ${mood === 'ghost' ? 'a ghost' : mood}`;
}

/** Name the browser tab after the page, so a row of Petto tabs can be told apart. */
export function usePageTitle(part?: string | null): void {
  const title = pageTitle(part);
  useEffect(() => {
    document.title = title;
  }, [title]);
}
