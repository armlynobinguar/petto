// Builds the browser extension into extension/dist, ready for "Load unpacked"
// in Chrome or Edge (chrome://extensions → Developer mode → Load unpacked).
//
//   pnpm ext:build                                  # talks to https://playpetto.xyz
//   pnpm ext:build --origin http://localhost:5173   # talks to `pnpm dev`
//   pnpm ext:build --zip dist/petto-extension.zip   # also packs it for download
//
// Scripts are bundled with rolldown (already used to check the Edge Functions),
// one self-contained file each: content scripts can't load modules.
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';
import { build } from 'rolldown';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const EXT = join(ROOT, 'extension');
const OUT = join(EXT, 'dist');

/** The Petto site to talk to, from --origin or PETTO_ORIGIN. Must be https, or http on localhost. */
export function parseOrigin(argv, env) {
  const i = argv.indexOf('--origin');
  const raw = (i >= 0 ? argv[i + 1] : env.PETTO_ORIGIN) || 'https://playpetto.xyz';
  const url = new URL(raw);
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) throw new Error(`Origin must be https (or http on localhost): ${raw}`);
  return url.origin;
}

/**
 * The manifest for a build: the app's version, permission for the chosen site only, and that site as the
 * homepage (the "Website" link on chrome://extensions and in the store).
 */
export function buildManifest(template, version, origin) {
  return { ...template, version, homepage_url: `${origin}/extension`, host_permissions: [`${origin}/*`] };
}

export async function buildExtension({ origin, out = OUT, log = console.log } = {}) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  for (const entry of ['background', 'content', 'popup']) {
    await build({
      input: join(EXT, 'src', `${entry}.ts`),
      platform: 'browser',
      transform: { define: { __PETTO_ORIGIN__: JSON.stringify(origin) } },
      output: { file: join(out, `${entry}.js`), format: 'iife', minify: false },
      logLevel: 'warn',
    });
  }

  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const template = JSON.parse(readFileSync(join(EXT, 'manifest.json'), 'utf8'));
  writeFileSync(join(out, 'manifest.json'), `${JSON.stringify(buildManifest(template, pkg.version, origin), null, 2)}\n`);

  cpSync(join(EXT, 'popup.html'), join(out, 'popup.html'));
  cpSync(join(EXT, 'popup.css'), join(out, 'popup.css'));
  cpSync(join(EXT, 'icons'), join(out, 'icons'), { recursive: true });
  mkdirSync(join(out, 'fonts'), { recursive: true });
  for (const f of ['archivo-black-latin-400.woff', 'space-grotesk-latin-700.woff']) cpSync(join(ROOT, 'public', 'fonts', f), join(out, 'fonts', f));

  log(`Petto extension ${pkg.version} for ${origin} → ${out}`);
  return out;
}

/** Every file under `dir`, as forward-slash paths relative to it, sorted. */
function listFiles(dir, base = dir) {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? listFiles(full, base) : [relative(base, full).split('\\').join('/')];
    });
}

/**
 * A plain zip of `files` (name → bytes), deflated, with a fixed timestamp so
 * the same build always gives the same bytes. Small on purpose: no dependency.
 */
export function zipFiles(files) {
  const DOS_TIME = 0;
  const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const packed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(packed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, packed);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + packed.length;
  }
  const dir = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, dir, end]);
}

/** Packs a built extension folder into a zip, files under a `petto/` folder so it unzips tidily. */
export function packExtension(dir, zipPath) {
  const files = listFiles(dir).map((name) => [`petto/${name}`, readFileSync(join(dir, name))]);
  mkdirSync(dirname(zipPath), { recursive: true });
  writeFileSync(zipPath, zipFiles(files));
  return zipPath;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  const out = await buildExtension({ origin: parseOrigin(argv, process.env) });
  const z = argv.indexOf('--zip');
  if (z >= 0) console.log(`Packed → ${packExtension(out, join(ROOT, argv[z + 1]))}`);
}
