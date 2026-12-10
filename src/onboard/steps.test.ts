import { describe, expect, it } from 'vitest';
import { SPECIES } from '../pet/species';
import { tourSteps } from './steps';

describe('tourSteps', () => {
  it('has four steps with unique ids on every device', () => {
    for (const mobile of [true, false]) {
      for (const standalone of [true, false]) {
        const steps = tourSteps({ mobile, standalone });
        expect(steps).toHaveLength(4);
        expect(new Set(steps.map((s) => s.id)).size).toBe(4);
      }
    }
  });

  it('uses real species', () => {
    for (const s of tourSteps({ mobile: false, standalone: false })) expect(SPECIES[s.species]).toBeDefined();
  });

  it('offers the home screen on a phone browser', () => {
    const last = tourSteps({ mobile: true, standalone: false }).at(-1)!;
    expect(last.id).toBe('home');
    expect(last.actions?.map((a) => a.to)).toContain('install');
  });

  it('does not offer installing once Petto is installed', () => {
    const last = tourSteps({ mobile: true, standalone: true }).at(-1)!;
    expect(last.id).toBe('zoo');
    expect(last.actions?.map((a) => a.to)).not.toContain('install');
  });

  it('points desktops at the extension', () => {
    const last = tourSteps({ mobile: false, standalone: false }).at(-1)!;
    expect(last.actions?.map((a) => a.to)).toContain('/extension');
  });

  it('only the last step has actions, and each has one primary route first', () => {
    const steps = tourSteps({ mobile: false, standalone: false });
    expect(steps.slice(0, -1).every((s) => !s.actions)).toBe(true);
    expect(steps.at(-1)!.actions).toHaveLength(2);
  });

  it('keeps copy short enough for a phone card', () => {
    for (const s of tourSteps({ mobile: true, standalone: false })) {
      expect(s.title.length).toBeLessThanOrEqual(30);
      expect(s.body.length).toBeLessThanOrEqual(180);
    }
  });
});
