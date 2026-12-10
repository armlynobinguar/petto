// Renders the home-screen icons in public/icons from public/favicon.svg with headless Chrome.
// Usage: node scripts/pwa-icons.mjs  (set CHROME to your Chrome/Edge binary if it isn't found)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'public', 'icons');
const svg = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8');
const chrome =
  process.env.CHROME ??
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find(existsSync);
if (!chrome) throw new Error('Chrome not found: set CHROME=/path/to/chrome');

// Plain icons use the rounded favicon. Maskable and Apple icons are full-bleed squares:
// the system rounds them itself, so the pet sits inside the 80% safe zone on yellow.
const ICONS = [
  { name: 'icon-192.png', size: 192, bleed: false },
  { name: 'icon-512.png', size: 512, bleed: false },
  { name: 'maskable-512.png', size: 512, bleed: true },
  { name: 'apple-touch-icon.png', size: 180, bleed: true },
];

mkdirSync(out, { recursive: true });
const tmp = join(tmpdir(), `petto-icons-${process.pid}`);
mkdirSync(tmp, { recursive: true });
const dataUri = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

for (const { name, size, bleed } of ICONS) {
  const inner = bleed ? Math.round(size * 0.8) : size;
  const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;background:${bleed ? '#FFE14D' : 'transparent'}"><img src="${dataUri}" width="${inner}" height="${inner}"></body></html>`;
  const page = join(tmp, `${name}.html`);
  writeFileSync(page, html);
  execFileSync(chrome, [
    '--headless=new',
    '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${size},${size}`,
    `--screenshot=${join(out, name)}`,
    `file:///${page.replace(/\\/g, '/')}`,
  ]);
  console.log(`public/icons/${name}`);
}
rmSync(tmp, { recursive: true, force: true });
