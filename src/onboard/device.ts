/** What kind of device and window Petto is running in. Pure where it can be, so it can be tested. */

export interface DeviceHints {
  userAgent: string;
  /** navigator.maxTouchPoints: iPadOS reports itself as a Mac, but has touch. */
  maxTouchPoints: number;
  /** matchMedia('(display-mode: standalone)').matches */
  standaloneMedia: boolean;
  /** navigator.standalone (iOS Safari's own flag). */
  iosStandalone?: boolean;
}

export function isIOS(h: Pick<DeviceHints, 'userAgent' | 'maxTouchPoints'>): boolean {
  if (/iPhone|iPad|iPod/i.test(h.userAgent)) return true;
  // iPadOS 13+ asks for desktop sites with a Mac user agent.
  return /Macintosh/.test(h.userAgent) && h.maxTouchPoints > 1;
}

export function isPhoneOrTablet(h: Pick<DeviceHints, 'userAgent' | 'maxTouchPoints'>): boolean {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(h.userAgent) || isIOS(h);
}

export function isStandalone(h: Pick<DeviceHints, 'standaloneMedia' | 'iosStandalone'>): boolean {
  return h.standaloneMedia || h.iosStandalone === true;
}

/** Reads the hints from the real browser (safe on the server). */
export function readHints(): DeviceHints {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return { userAgent: '', maxTouchPoints: 0, standaloneMedia: false };
  const nav = navigator as Navigator & { standalone?: boolean };
  return {
    userAgent: nav.userAgent,
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    standaloneMedia: typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches,
    iosStandalone: nav.standalone,
  };
}
