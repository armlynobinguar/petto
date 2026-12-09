import { describe, expect, it } from 'vitest';
import type { PetSummary } from '../pet/summary';
import { toHtml } from './h';
import { emptyRow, toggleRow, watchRow } from './popup-views';

const ORIGIN = 'https://playpetto.xyz';
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const item = { mint: BONK, symbol: 'BONK', name: 'Ember' };
const pet = {
  mint: BONK,
  name: 'Ember',
  species: 'puppo',
  mood: 'thriving',
  accessory: null,
  symbol: 'BONK',
  change24h: '+12.0%',
} as PetSummary;

describe('popup views', () => {
  it('shows a live pet with its mood, today and links', () => {
    const html = toHtml(watchRow(item, { status: 'ok', pet }, ORIGIN));
    expect(html).toContain('Ember the Puppo');
    expect(html).toContain('$BONK · +12.0% today');
    expect(html).toContain('>THRIVING<');
    expect(html).toContain(`href="${ORIGIN}/pet/${BONK}"`);
    expect(html).toContain(`data-remove="${BONK}"`);
    expect(toHtml(watchRow(item, { status: 'ok', pet, stale: true }, ORIGIN))).toContain('last check-up');
  });

  it('says why a pet is not showing', () => {
    expect(toHtml(watchRow(item, undefined, ORIGIN))).toContain('Checking on it…');
    expect(toHtml(watchRow(item, { status: 'none' }, ORIGIN))).toContain('No market data right now');
    expect(toHtml(watchRow(item, { status: 'busy', retryAt: 0 }, ORIGIN))).toContain('Petto is catching its breath');
    expect(toHtml(watchRow(item, null, ORIGIN))).toContain('Napping, try again soon');
  });

  it('falls back to a short mint when a pet has no symbol yet', () => {
    expect(toHtml(watchRow({ mint: BONK, symbol: '', name: '' }, undefined, ORIGIN))).toContain('DezX…B263');
  });

  it('has an empty state and switches', () => {
    expect(toHtml(emptyRow())).toContain('No pets yet.');
    expect(toHtml(toggleRow('site:x', 'X', true))).toBe(
      '<li><label class="toggle"><span>X</span><input type="checkbox" data-toggle="site:x" checked/></label></li>',
    );
    expect(toHtml(toggleRow('site:x', 'X', false))).not.toContain('checked');
  });
});
