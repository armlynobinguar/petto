import { describe, expect, it } from 'vitest';
import { LIMITS } from '../detect/scan';
import type { Message } from '../messages';
import type { PetSummary } from '../pet/summary';
import { TickerBook } from '../resolve/book';
import { PagePets } from './pets';

const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const CAT = '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr';

const pet = (mint: string, symbol: string) => ({ mint, symbol }) as PetSummary;

function fake(answer: (m: Message) => unknown) {
  const sent: Message[] = [];
  const ask = (async (m: Message) => {
    sent.push(m);
    return answer(m);
  }) as ConstructorParameters<typeof PagePets>[1];
  return { sent, ask };
}

describe('PagePets', () => {
  it('asks for each mint once per page', async () => {
    const { sent, ask } = fake(() => ({ status: 'ok', pet: pet(BONK, 'BONK') }));
    const pets = new PagePets(new TickerBook([]), ask);
    await Promise.all([pets.get(BONK), pets.get(BONK)]);
    await pets.get(BONK);
    expect(sent).toEqual([{ type: 'pet', mint: BONK }]);
  });

  it('asks again after a failure, and on refresh', async () => {
    const { sent, ask } = fake(() => ({ status: 'busy', retryAt: 0 }));
    const pets = new PagePets(new TickerBook([]), ask);
    await pets.get(BONK);
    await pets.get(BONK);
    await pets.refresh(BONK);
    expect(sent).toHaveLength(3);
  });

  it('stops looking up new mints past the page limit', async () => {
    const { sent, ask } = fake(() => ({ status: 'none' }));
    const pets = new PagePets(new TickerBook([]), ask);
    // Distinct fake mints: the limit counts before any validation.
    for (let i = 0; i < LIMITS.lookups + 5; i++) await pets.get(`mint${i}`);
    expect(sent).toHaveLength(LIMITS.lookups);
  });

  it('learns tickers from pets on the page', async () => {
    const { ask } = fake(() => ({ status: 'ok', pet: pet(CAT, 'CAT') }));
    const pets = new PagePets(new TickerBook([]), ask);
    await pets.get(CAT);
    expect(await pets.resolveTicker('$cat')).toBe(CAT);
  });

  it('loads trending tokens once, only for tickers it does not know', async () => {
    const { sent, ask } = fake((m) => (m.type === 'trending' ? [{ symbol: 'CAT', mint: CAT }] : null));
    const pets = new PagePets(new TickerBook(), ask);
    expect(await pets.resolveTicker('BONK')).toBe(BONK);
    expect(sent).toEqual([]);
    expect(await pets.resolveTicker('CAT')).toBe(CAT);
    expect(await pets.resolveTicker('NOPE')).toBeNull();
    expect(sent).toEqual([{ type: 'trending' }]);
  });

  it('copes with the worker being unreachable', async () => {
    const { ask } = fake(() => null);
    const pets = new PagePets(new TickerBook([]), ask);
    expect(await pets.get(BONK)).toBeNull();
    expect(await pets.resolveTicker('CAT')).toBeNull();
    expect(await pets.poolMint(BONK)).toBeNull();
  });
});
