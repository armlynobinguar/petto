import { readdirSync, readFileSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { join } from 'node:path';
import { build } from 'rolldown';
import { describe, expect, it } from 'vitest';

/**
 * Bundles each Edge Function the way Vercel resolves Edge code, and fails on
 * Node built-ins Edge doesn't have. Vercel uses the conditions below and a
 * package's "browser" field only when it is a string; an object-form field (as
 * in @solana/web3.js) is ignored and "module" wins, which for web3.js is the Node
 * build (http, https, zlib, stream): the deploy fails. Edge does provide buffer,
 * events, util, assert and async_hooks.
 */
const EDGE_HAS = new Set(['buffer', 'events', 'util', 'assert', 'async_hooks']);
const NODE_ONLY = new Set([...builtinModules, ...builtinModules.map((m) => `node:${m}`)].filter((m) => !EDGE_HAS.has(m.replace(/^node:/, ''))));

const API = join(__dirname, '..');
const edge = readdirSync(API).filter((f) => f.endsWith('.ts') && /runtime: 'edge'/.test(readFileSync(join(API, f), 'utf8')));

describe('Edge Functions bundle for the edge', () => {
  it.each(edge)('%s uses no Node-only modules', { timeout: 30_000 }, async (file) => {
    const found = new Set<string>();
    await build({
      input: join(API, file),
      platform: 'neutral',
      resolve: { conditionNames: ['edge-light', 'browser', 'module', 'import', 'require', 'default'], mainFields: ['module', 'main'] },
      external: (id) => {
        // Vercel loads `.wasm?module` imports itself (@vercel/og's renderer).
        if (id.endsWith('.wasm?module')) return true;
        if (!NODE_ONLY.has(id)) return false;
        found.add(id);
        return true;
      },
      write: false,
      logLevel: 'silent',
    });
    expect([...found]).toEqual([]);
  });
});
