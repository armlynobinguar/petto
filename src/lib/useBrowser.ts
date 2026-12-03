import { useEffect, useState } from 'react';
import { BROWSERS, detectBrowser, type BrowserId } from './browser';

/** The visitor's browser, detected after mount (defaults to Chrome). */
export function useBrowser() {
  const [id, setId] = useState<BrowserId>('chrome');
  useEffect(() => {
    detectBrowser().then(setId);
  }, []);
  return BROWSERS[id];
}
