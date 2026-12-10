/**
 * Registers the service worker in production builds. Dev skips it, so Vite's
 * hot reload never fights a cached shell.
 */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // No offline shell this visit; everything else works the same.
    });
  });
}
