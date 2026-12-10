import type { InstallWay } from './install';

export interface NudgeContext {
  mobile: boolean;
  install: InstallWay;
  /** Flags the visitor already closed. */
  closed: { install: boolean; extension: boolean };
  /** The walkthrough is open: never stack a nudge on top of it. */
  touring: boolean;
}

/**
 * At most one gentle nudge at a time: add Petto to the home screen on
 * phones, or get the extension on desktops. Each shows until it's closed
 * once. (The extension doesn't run on Petto's own site, so the page can't
 * tell whether it's installed: closing the nudge is the signal.)
 */
export function pickNudge(c: NudgeContext): 'install' | 'extension' | null {
  if (c.touring) return null;
  if (c.mobile) return !c.closed.install && (c.install === 'prompt' || c.install === 'ios') ? 'install' : null;
  return c.closed.extension ? null : 'extension';
}
