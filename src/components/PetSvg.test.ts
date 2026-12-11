import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PetSvg } from './PetSvg';

const html = (props: Parameters<typeof PetSvg>[0]) => renderToStaticMarkup(createElement(PetSvg, props));

describe('PetSvg', () => {
  it('draws a still pet without motion classes by default', () => {
    const out = html({ species: 'puppo', mood: 'happy' });
    expect(out).not.toContain('class="pm ');
    expect(out).toContain('pm__eyes');
  });

  it('wraps an animated pet in its mood loop with the loop length', () => {
    const out = html({ species: 'kitto', mood: 'thriving', animated: true });
    expect(out).toContain('class="pm pm--bounce pm--blink"');
    expect(out).toContain('--pm-period:900ms');
    expect(out).toContain('data-fx="twinkle"');
    expect(out).toContain('class="pm__idle"');
  });

  it('leaves the effect still for moods without one', () => {
    expect(html({ species: 'kitto', mood: 'happy', animated: true })).not.toContain('data-fx');
  });

  it('plays only the reaction on a still pet', () => {
    const out = html({ species: 'froggo', mood: 'sick', reacting: true });
    expect(out).toContain('class="pm pm--sneeze"');
    expect(out).not.toContain('pm--shiver');
  });
});
