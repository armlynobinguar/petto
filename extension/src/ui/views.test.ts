import { describe, expect, it } from 'vitest';
import type { PetSummary } from '../pet/summary';
import { toHtml } from './h';
import { badgeView, cardView, cornerView, nappingView, todayLine } from './views';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const pet: PetSummary = {
  mint: BONK,
  name: 'Ember',
  species: 'puppo',
  stage: 'Legend',
  mood: 'happy',
  stats: { health: 100, hunger: 83, mood: 50, family: 100, energy: 51 },
  traits: ['Crowd Pleaser', 'Whale Magnet', 'Big Family', 'Fourth'],
  accessory: 'crown',
  symbol: 'BONK',
  tokenName: 'Bonk',
  liquidity: '$1.3M',
  volume24h: '$320K',
  change24h: '+0.2%',
  profileUrl: `https://playpetto.xyz/pet/${BONK}`,
};

describe('views', () => {
  it('badge: the pet, its mood colour and an accessible label', () => {
    const html = toHtml(badgeView(pet));
    expect(html).toContain('class="badge"');
    expect(html).toContain('background:#9FD8FF');
    expect(html).toContain('aria-label="Ember the Puppo, the $BONK pet, is happy. Open its card."');
    expect(html).toContain(`data-mint="${BONK}"`);
    expect(html).toContain('>HAPPY</span>');
    expect(toHtml(badgeView(pet, true))).toContain('class="badge stale"');
  });

  it("card: title, today's numbers, stats, top traits and links", () => {
    const html = toHtml(cardView(pet, { watched: false }));
    expect(html).toContain('EMBER THE PUPPO');
    expect(html).toContain('$BONK · Bonk · Legend · Common');
    expect(html).toContain('+0.2% today · $320K traded · $1.3M liquidity');
    expect(html).toContain('width:83%;background:#FFB8D9');
    expect(html).toContain('Crowd Pleaser · Whale Magnet · Big Family<');
    expect(html).not.toContain('Fourth');
    expect(html).toContain(`href="https://playpetto.xyz/pet/${BONK}" target="_blank" rel="noopener noreferrer">OPEN PET`);
    expect(html).toContain('aria-pressed="false">WATCH<');
    expect(html).toContain('Data by CoinGecko API');
    expect(toHtml(cardView(pet, { watched: true }))).toContain('aria-pressed="true">WATCHING<');
  });

  it('card: says when it is showing the last check-up', () => {
    expect(toHtml(cardView(pet, { watched: false, stale: true }))).toContain('Petto is busy, so this is the last check-up.');
  });

  it('card: leaves out what the pet does not know', () => {
    const bare = { ...pet, liquidity: undefined, volume24h: undefined, change24h: undefined, traits: [] };
    expect(todayLine(bare)).toBe('');
    const html = toHtml(cardView(bare, { watched: false }));
    expect(html).not.toContain('class="today"');
    expect(html).not.toContain('class="traits"');
  });

  it('escapes token names from the API', () => {
    const html = toHtml(cardView({ ...pet, tokenName: '<img src=x onerror=alert(1)>' }, { watched: false }));
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('corner: the pet with its ticker and mood, and a close button', () => {
    const html = toHtml(cornerView(pet));
    expect(html).toContain('$BONK · HAPPY');
    expect(html).toContain('data-action="close"');
  });

  it('napping: explains a rate limit or an outage', () => {
    expect(toHtml(nappingView('busy', 20))).toContain('Trying again in 20s.');
    const err = toHtml(nappingView('error'));
    expect(err).toContain('Your pet is napping.');
    expect(err).toContain('data-action="retry"');
  });
});
