import { describe, expect, it } from 'vitest';
import { BROWSERS, INSTALLABLE } from './browser';

describe('browser support', () => {
  it('lists only browsers the Chrome build installs on', () => {
    expect(INSTALLABLE.map((b) => b.id)).toEqual(['chrome', 'brave', 'edge', 'opera', 'arc']);
    expect(INSTALLABLE.every((b) => b.supported)).toBe(true);
  });

  it("doesn't offer Firefox or Safari until they have a listing", () => {
    expect(BROWSERS.firefox.supported).toBe(false);
    expect(BROWSERS.firefox.store).toBe('Coming soon');
    expect(BROWSERS.safari.supported).toBe(false);
  });
});
