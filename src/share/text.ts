import { fmtPct, fmtUsd, type Pet } from '../pet/engine';
import { SPECIES } from '../pet/species';
import { ticker } from '../nft/metadata';
import { X_MAX_LENGTH, X_URL_LENGTH, xLength } from './xlength';

/**
 * The post people share: one line in the pet's mood, grounded in the same
 * live numbers the pet is built from.
 */

/** Token names and symbols come from anyone: keep them on one line. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** "Mochi the $BONK Puppo" */
export function petTitle(pet: Pet): string {
  return `${oneLine(pet.name)} the ${oneLine(ticker(pet.token.symbol))} ${SPECIES[pet.species].name}`;
}

/** The headline for the pet's current mood. */
export function moodLine(pet: Pet): string {
  const t = pet.token;
  const who = petTitle(pet);
  switch (pet.mood) {
    case 'thriving':
      return `🚀 ${who} is THRIVING: ${fmtPct(t.change24h)} today and ${fmtUsd(t.volume24h)} traded.`;
    case 'happy':
      return `😊 ${who} is happy and well fed. Calm market, steady snacks.`;
    case 'hungry':
      return `🍽️ ${who} is HUNGRY: only ${fmtUsd(t.volume24h)} traded today. Somebody feed this pet!`;
    case 'sick':
      return t.sells24h > t.buys24h
        ? `🤒 ${who} is feeling SICK: ${t.sells24h} sells vs ${t.buys24h} buys today.`
        : `🤒 ${who} is feeling SICK: liquidity is thin at ${fmtUsd(t.liquidityUsd)}.`;
    case 'critical':
      return `🚨 ${who} is CRITICAL: liquidity is down to ${fmtUsd(t.liquidityUsd)}. Don't let it fade.`;
    case 'ghost':
      return `👻 RIP ${who}. The pool is gone.`;
  }
}

export const SHARE_CALL = 'How is your token doing? Check on your pet 👇';
export const SHARE_TAGS = '#Petto #Solana';
export const SHARE_CREDIT = 'Data by @coingecko';

/**
 * The full post text, without the link: X's intent adds the link after a
 * space, and that link counts 23. Extras are dropped, least useful first,
 * until the post fits; a very long pet name is shortened last.
 */
export function shareText(pet: Pet, withLink = true): string {
  const budget = X_MAX_LENGTH - (withLink ? X_URL_LENGTH + 1 : 0);
  const head = moodLine(pet);
  const extras = [SHARE_CALL, SHARE_CREDIT, SHARE_TAGS];
  for (let keep = extras.length; keep >= 0; keep--) {
    const text = [head, ...extras.slice(0, keep)].join('\n\n');
    if (xLength(text) <= budget) return text;
  }
  // Only a pathological name or symbol gets here: shorten the headline itself.
  const chars = [...head];
  while (chars.length && xLength(`${chars.join('')}…`) > budget) chars.pop();
  return `${chars.join('')}…`;
}
