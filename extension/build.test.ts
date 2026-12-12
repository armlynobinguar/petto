import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { inflateRawSync } from 'node:zlib';
import { buildExtension, buildManifest, packExtension, parseOrigin, zipFiles } from '../scripts/build-extension.mjs';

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
  it('asks for the chosen site only, and links back to its extension page', () => {
    expect(buildManifest({ name: 'Petto', host_permissions: ['x'] }, '1.2.3', 'http://localhost:5173')).toEqual({
      name: 'Petto',
      version: '1.2.3',
      homepage_url: 'http://localhost:5173/extension',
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

/** Reads a zip back through its central directory: name → bytes. */
function unzip(zip: Buffer): Map<string, Buffer> {
  const end = zip.length - 22;
  expect(zip.readUInt32LE(end)).toBe(0x06054b50);
  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  const files = new Map<string, Buffer>();
  for (let i = 0; i < count; i++) {
    expect(zip.readUInt32LE(at)).toBe(0x02014b50);
    const size = zip.readUInt32LE(at + 20);
    const nameLen = zip.readUInt16LE(at + 28);
    const local = zip.readUInt32LE(at + 42);
    const name = zip.toString('utf8', at + 46, at + 46 + nameLen);
    const dataAt = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    files.set(name, inflateRawSync(zip.subarray(dataAt, dataAt + size)));
    at += 46 + nameLen;
  }
  return files;
}

describe('packExtension', () => {
  it('round-trips files through the zip and always gives the same bytes', () => {
    const files: [string, Buffer][] = [
      ['a.txt', Buffer.from('hello pets')],
      ['icons/16.png', Buffer.alloc(300, 7)],
    ];
    const zip = zipFiles(files);
    expect(unzip(zip)).toEqual(new Map(files));
    expect(zipFiles(files).equals(zip)).toBe(true);
  });

  it('packs a whole build under petto/, ready for Load unpacked', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'petto-zip-'));
    try {
      const out = await buildExtension({ origin: 'https://playpetto.xyz', out: join(dir, 'ext'), log: () => {} });
      const files = unzip(readFileSync(packExtension(out, join(dir, 'petto-extension.zip'))));
      for (const f of [
        'manifest.json',
        'background.js',
        'content.js',
        'popup.js',
        'popup.html',
        'popup.css',
        'icons/128.png',
        'fonts/archivo-black-latin-400.woff',
      ]) {
        expect(files.has(`petto/${f}`), f).toBe(true);
      }
      expect(files.get('petto/manifest.json')!.equals(readFileSync(join(out, 'manifest.json')))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});
