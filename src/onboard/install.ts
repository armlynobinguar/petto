import { useEffect, useState } from 'react';
import { isIOS, isStandalone, readHints } from './device';

/** Chrome's install event (not in the DOM typings yet). */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/**
 * How this visitor can add Petto to their home screen:
 * - `prompt`: the browser offered an install dialog we can open.
 * - `ios`: Safari's Share → Add to Home Screen (iOS has no install dialog).
 * - `installed`: already running as the app, or just installed.
 * - `none`: this browser can't install web apps (or hasn't offered to yet).
 */
export type InstallWay = 'prompt' | 'ios' | 'installed' | 'none';

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/**
 * Starts listening for the browser's install offer. Call once at startup:
 * Chrome fires `beforeinstallprompt` early, before any page has mounted.
 */
export function listenForInstall() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (e) => {
    // Keep the mini-infobar away; Petto shows its own button at a better moment.
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    notify();
  });
}

export function installWay(): InstallWay {
  const h = readHints();
  if (installed || isStandalone(h)) return 'installed';
  if (deferred) return 'prompt';
  if (isIOS(h)) return 'ios';
  return 'none';
}

/** Opens the browser's install dialog. Resolves true if the visitor accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // A prompt can only be used once.
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === 'accepted') installed = true;
  notify();
  return outcome === 'accepted';
}

/** The current install way, updated when the browser offers or completes an install. */
export function useInstall(): InstallWay {
  const [way, setWay] = useState<InstallWay>(installWay);
  useEffect(() => {
    const l = () => setWay(installWay());
    listeners.add(l);
    l();
    return () => void listeners.delete(l);
  }, []);
  return way;
}
