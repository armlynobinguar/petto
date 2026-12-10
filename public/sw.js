/*
 * Petto's service worker. Keeps the app shell and its hashed assets on the
 * phone so Petto opens instantly from the home screen, and still opens (with
 * an offline note) when there's no signal. Market data is never cached here:
 * a pet must always show the token as it is now.
 */
const VERSION = 'petto-v1';
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirstPage(request) {
  try {
    const res = await fetch(request);
    if (res.ok) (await caches.open(VERSION)).put('/', res.clone());
    return res;
  } catch {
    // Every route is the same single-page shell, so the cached home page can serve any of them.
    return (await caches.match('/')) ?? Response.error();
  }
}

async function cacheFirst(request) {
  const hit = await caches.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) (await caches.open(VERSION)).put(request, res.clone());
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(VERSION);
  const hit = await cache.match(request);
  const fresh = fetch(request)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(request, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit ?? fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Live data, share cards, Blinks and the RPC proxy always go to the network.
  if (url.origin === self.location.origin && (url.pathname.startsWith('/api/') || url.pathname.startsWith('/s/'))) return;

  if (request.mode === 'navigate') return event.respondWith(networkFirstPage(request));

  // Vite's hashed bundles never change under the same name.
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) return event.respondWith(cacheFirst(request));

  if (url.origin === self.location.origin && (url.pathname.startsWith('/icons/') || url.pathname.startsWith('/fonts/')))
    return event.respondWith(cacheFirst(request));

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') return event.respondWith(staleWhileRevalidate(request));
});
