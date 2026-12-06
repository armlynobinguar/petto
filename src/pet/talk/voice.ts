/**
 * Each species sounds a little different. A reply sometimes opens with a sound or an action in
 * the species' voice, picked deterministically from the reply so the same answer always reads
 * the same. Unwell pets drop the bouncy ones.
 */
import { hash, type Pet } from '../engine';
import type { SpeciesId } from '../species';

const CHEERFUL: Record<SpeciesId, string[]> = {
  puppo: ['Woof!', '*wags tail*', 'Bork!'],
  kitto: ['Mrrp.', '*flicks tail*', '*stretches*'],
  froggo: ['Ribbit!', '*blinks slowly*', '*hops onto a lily pad*'],
  bunbun: ['*nose twitch*', 'Hop hop!', '*ears perk up*'],
  blobby: ['*wobbles*', 'Blorp!', '*jiggles*'],
  draggo: ['*puffs a smoke ring*', 'Rawr.', '*counts gold*'],
};

const UNWELL: Record<SpeciesId, string[]> = {
  puppo: ['*whimpers*', '*ears droop*'],
  kitto: ['*hisses softly*', '*curls up*'],
  froggo: ['*croaks weakly*', '*sinks lower in the pond*'],
  bunbun: ['*trembles*', '*hides in the burrow*'],
  blobby: ['*sags*', '*goes a little grey*'],
  draggo: ['*coughs a tiny ember*', '*guards the last coin*'],
};

/** The sound or action a reply might open with, or null on the replies that go without. */
export function interjection(pet: Pet, text: string): string | null {
  const h = hash(`${pet.species}:${text}`);
  if (h % 3 !== 0) return null;
  const unwell = pet.mood === 'sick' || pet.mood === 'critical' || pet.mood === 'ghost';
  const list = (unwell ? UNWELL : CHEERFUL)[pet.species];
  return list[Math.floor(h / 3) % list.length];
}

/** The reply in the pet's voice. */
export function inVoice(pet: Pet, text: string): string {
  const i = interjection(pet, text);
  return i ? `${i} ${text}` : text;
}
