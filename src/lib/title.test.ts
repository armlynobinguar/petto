import { describe, expect, it } from 'vitest';
import { pageTitle, petTitle, SITE_TITLE } from './title';

describe('pageTitle', () => {
  it('puts the page first and Petto last', () => {
    expect(pageTitle('Adopt an egg')).toBe('Adopt an egg · Petto');
  });

  it('falls back to the site title when the page has nothing to add', () => {
    expect(pageTitle()).toBe(SITE_TITLE);
    expect(pageTitle(null)).toBe(SITE_TITLE);
    expect(pageTitle('   ')).toBe(SITE_TITLE);
  });

  it('trims stray whitespace', () => {
    expect(pageTitle('  Arena ')).toBe('Arena · Petto');
  });

  it('matches the title in index.html, so the first paint and the app agree', async () => {
    const { readFileSync } = await import('node:fs');
    expect(readFileSync('index.html', 'utf8')).toContain(`<title>${SITE_TITLE}</title>`);
  });
});

describe('petTitle', () => {
  it('says how the pet is doing', () => {
    expect(petTitle('Ember', 'BONK', 'happy')).toBe('Ember ($BONK) is happy');
  });

  it('reads naturally for ghosts', () => {
    expect(petTitle('Pixel', 'BLIP', 'ghost')).toBe('Pixel ($BLIP) is a ghost');
  });
});
