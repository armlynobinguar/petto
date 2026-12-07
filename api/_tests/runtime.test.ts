import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Vercel bundles Edge Functions but not Node ones, and this package is ESM, so a
 * Node function importing extensionless paths from src/ crashes on load
 * (FUNCTION_INVOCATION_FAILED). Every deployed function that reaches into src/
 * must be an Edge Function with a default export.
 */
const API = join(__dirname, '..');
const functions = readdirSync(API).filter((f) => f.endsWith('.ts'));

describe('deployed functions', () => {
  it.each(functions)('%s runs on the edge if it imports from src/', (file) => {
    const code = readFileSync(join(API, file), 'utf8');
    if (!/from '\.\.\/src\//.test(code)) return;
    expect(code).toMatch(/export const config = \{ runtime: 'edge' \}/);
    expect(code).toMatch(/export default (async )?function/);
  });
});
