import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildExtension, buildManifest, parseOrigin } from '../scripts/build-extension.mjs';

describe('parseOrigin', () => {
  it('defaults to playpetto.xyz and reads --origin or PETTO_ORIGIN', () => {
    expect(parseOrigin([], {})).toBe('https://playpetto.xyz');
    expect(parseOrigin(['--origin', 'http://localhost:5173/'], {})).toBe('http://localhost:5173');
    expect(parseOrigin([], { PETTO_ORIGIN: 'https://preview.playpetto.xyz' })).toBe('https://preview.playpetto.xyz');
  });

  it('refuses plain http anywhere but localhost', () => {
    expect(() => parseOrigin(['--origin', 'http://example.com'], {})).toThrow('Origin must be https');
  });
});

describe('buildManifest', () => {
  it('asks for the chosen site only', () => {
    expect(buildManifest({ name: 'Petto', host_permissions: ['x'] }, '1.2.3', 'http://localhost:5173')).toEqual({
      name: 'Petto',
      version: '1.2.3',
      host_permissions: ['http://localhost:5173/*'],
    });
  });
});

describe('pnpm ext:build', () => {
  let out: string;
  beforeAll(async () => {
    out = mkdtempSync(join(tmpdir(), 'petto-ext-'));
    await buildExtension({ origin: 'https://playpetto.xyz', out, log: () => {} });
  }, 60_000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  const read = (f: string) => readFileSync(join(out, f), 'utf8');

  it('writes a Manifest V3 extension whose every file exists', () => {
    const m = JSON.parse(read('manifest.json'));
    const pkg = JSON.parse(readFileSync(join(__dirname, '..', 'package.json'), 'utf8'));
    expect(m.manifest_version).toBe(3);
    expect(m.version).toBe(pkg.version);
    expect(m.permissions).toEqual(['storage']);
    expect(m.host_permissions).toEqual(['https://playpetto.xyz/*']);
    const files = [
      m.background.service_worker,
      m.action.default_popup,
      ...m.content_scripts[0].js,
      ...Object.values(m.icons as Record<string, string>),
      'popup.js',
      'popup.css',
    ];
    for (const f of files) expect(existsSync(join(out, f)), f).toBe(true);
    for (const f of ['archivo-black-latin-400.woff', 'space-grotesk-latin-700.woff']) expect(existsSync(join(out, 'fonts', f))).toBe(true);
  });

  it('bundles each script into one classic script with the site baked in', () => {
    for (const f of ['background.js', 'content.js', 'popup.js']) {
      const js = read(f);
      expect(js).not.toMatch(/^\s*(import|export)\s/m);
      expect(js).not.toContain('__PETTO_ORIGIN__');
    }
    expect(read('background.js')).toContain('https://playpetto.xyz');
  });

  it('never builds markup from strings in the content script, and carries no secrets', () => {
    const content = read('content.js');
    expect(content).not.toMatch(/\.innerHTML\s*=|insertAdjacentHTML|document\.write/);
    for (const f of ['background.js', 'content.js', 'popup.js']) {
      const js = read(f);
      expect(js).not.toMatch(/COINGECKO_API_KEY|x-cg-(pro|demo)-api-key|CG-[A-Za-z0-9]{10,}/);
      expect(js).not.toContain('api.coingecko.com');
    }
  });
});
