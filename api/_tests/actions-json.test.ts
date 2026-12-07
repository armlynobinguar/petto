import { describe, expect, it } from 'vitest';
import actions from '../../public/actions.json';
import vercel from '../../vercel.json';
import type { ActionsJson } from '../../src/actions/spec';

describe('/actions.json', () => {
  const rules = (actions as ActionsJson).rules;

  it('maps pet profiles and share links to the pet Action', () => {
    expect(rules).toContainEqual({ pathPattern: '/pet/*', apiPath: '/api/actions/pet/*' });
    expect(rules).toContainEqual({ pathPattern: '/s/*', apiPath: '/api/actions/pet/*' });
  });

  it('lets Action URLs resolve to themselves', () => {
    expect(rules).toContainEqual({ pathPattern: '/api/actions/**', apiPath: '/api/actions/**' });
  });

  it('is served with open CORS', () => {
    const entry = vercel.headers.find((h) => h.source === '/actions.json');
    expect(entry?.headers).toContainEqual({ key: 'Access-Control-Allow-Origin', value: '*' });
  });

  it('routes pet Actions to their function before the app catch-all', () => {
    const sources = vercel.rewrites.map((r) => r.source);
    const route = sources.indexOf('/api/actions/pet/:mint');
    expect(vercel.rewrites[route].destination).toBe('/api/action?mint=:mint');
    expect(route).toBeLessThan(sources.length - 1);
  });
});
