// Builds the browser extension into extension/dist, ready for "Load unpacked"
// in Chrome or Edge (chrome://extensions → Developer mode → Load unpacked).
//
//   pnpm ext:build                                  # talks to https://playpetto.xyz
//   pnpm ext:build --origin http://localhost:5173   # talks to `pnpm dev`
//
// Scripts are bundled with rolldown (already used to check the Edge Functions),
// one self-contained file each: content scripts can't load modules.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

/** The manifest for a build: the app's version, and permission for the chosen site only. */
export function buildManifest(template, version, origin) {
  return { ...template, version, host_permissions: [`${origin}/*`] };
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

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await buildExtension({ origin: parseOrigin(process.argv.slice(2), process.env) });
}
