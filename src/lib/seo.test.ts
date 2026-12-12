import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (p: string) => readFileSync(p, 'utf8');
const ORIGIN = 'https://playpetto.xyz';

describe('robots.txt and the sitemap', () => {
  const sitemap = read('public/sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const routes = [...read('src/App.tsx').matchAll(/path="([a-z]+)"/g)].map((m) => m[1]);

  it('points robots at the sitemap and keeps crawlers out of the API', () => {
    const robots = read('public/robots.txt');
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
    expect(robots).toMatch(/^Disallow: \/api\/$/m);
  });

  it('lists every public page the app routes, on the live origin', () => {
    expect(locs.every((l) => l.startsWith(`${ORIGIN}/`))).toBe(true);
    const listed = new Set(locs.map((l) => new URL(l).pathname.split('/')[1]));
    for (const r of routes.filter((r) => r !== 'share')) expect(listed, r).toContain(r);
  });

  it('keeps the share target out: it only means something with a shared link', () => {
    expect(locs.some((l) => l.endsWith('/share'))).toBe(false);
  });

  it('names the same origin as the link previews', () => {
    expect(read('index.html')).toContain(`<meta property="og:url" content="${ORIGIN}/" />`);
  });
});
