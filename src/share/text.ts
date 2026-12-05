import { fmtPct, fmtUsd, type Pet } from '../pet/engine';
import { SPECIES } from '../pet/species';
import { ticker } from '../nft/metadata';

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
