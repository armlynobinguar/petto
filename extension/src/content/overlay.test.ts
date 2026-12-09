import { describe, expect, it } from 'vitest';
import { placeCard } from './overlay';

const view = { w: 1280, h: 800 };

describe('placeCard', () => {
  it('opens below the badge when there is room', () => {
    expect(placeCard({ top: 100, bottom: 122, left: 400 }, 380, view)).toEqual({ left: 400, top: 130 });
  });

  it('opens above when the badge is near the bottom', () => {
    expect(placeCard({ top: 700, bottom: 722, left: 400 }, 380, view)).toEqual({ left: 400, top: 312 });
  });

  it('stays inside the window on the right and at the top', () => {
    expect(placeCard({ top: 100, bottom: 122, left: 1250 }, 380, view).left).toBe(1280 - 300 - 8);
    expect(placeCard({ top: 50, bottom: 72, left: 0 }, 900, view)).toEqual({ left: 8, top: 8 });
  });
});
