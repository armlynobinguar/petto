import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const read = (p: string) => readFileSync(join(root, p), 'utf8');

describe('web app manifest', () => {
  const m = JSON.parse(read('public/manifest.webmanifest'));

  it('is installable: name, standalone, start url and both icon sizes', () => {
    expect(m.short_name).toBe('Petto');
    expect(m.display).toBe('standalone');
    expect(m.start_url.startsWith('/')).toBe(true);
    const sizes = m.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(m.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true);
  });

  it('points only at icons that exist', () => {
    const srcs = [...m.icons, ...m.shortcuts.flatMap((s: { icons: unknown[] }) => s.icons)].map((i: { src: string }) => i.src);
    for (const src of srcs) expect(existsSync(join(root, 'public', src)), src).toBe(true);
  });

  it('shares into a route the app has', () => {
    expect(m.share_target.action).toBe('/share');
    expect(m.share_target.method).toBe('GET');
    expect(read('src/App.tsx')).toContain('path="share"');
  });

  it('is linked from the page, with the Apple icon', () => {
    const html = read('index.html');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(existsSync(join(root, 'public/icons/apple-touch-icon.png'))).toBe(true);
  });
});

describe('service worker', () => {
  const sw = read('public/sw.js');

  it('never answers API, share or Blink requests from cache', () => {
    expect(sw).toMatch(/pathname\.startsWith\('\/api\/'\)/);
    expect(sw).toMatch(/pathname\.startsWith\('\/s\/'\)/);
  });

  it('is served uncached so updates reach phones', () => {
    const vercel = JSON.parse(read('vercel.json'));
    const h = vercel.headers.find((x: { source: string }) => x.source === '/sw.js');
    expect(h.headers).toContainEqual({ key: 'Cache-Control', value: 'no-cache' });
  });
});
