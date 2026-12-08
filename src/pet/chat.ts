/**
 * The pet chat's entry point. Replies come from `talk/`: intent recognition, a 30-day memory
 * and answers grounded only in the token's real data, in the pet's own voice.
 */
import type { FanWall } from '../actions/feed';
import type { Pet } from './engine';
import type { PetHistory } from './history';
import type { TalkContext } from './talk/answers';
import { EMPTY_MEMORY, respond, type Memory, type Reply } from './talk/respond';

export type { Memory, Reply } from './talk/respond';
export { EMPTY_MEMORY } from './talk/respond';
export { SOURCE_LABEL, type Source } from './talk/answers';

/** The pet's reply to one message, with what it used and what to ask next. */
export function chat(
  pet: Pet,
  question: string,
  opts: { history?: PetHistory | null; solChange24h?: number | null; fans?: FanWall | null; seasonEntry?: TalkContext['seasonEntry']; memory?: Memory } = {},
): Reply {
  return respond(
    { pet, history: opts.history ?? null, solChange24h: opts.solChange24h, fans: opts.fans, seasonEntry: opts.seasonEntry },
    question,
    opts.memory ?? EMPTY_MEMORY,
  );
}

/** Just the text of a reply, for callers that don't keep a conversation. */
export function reply(pet: Pet, question: string): string {
  return chat(pet, question).text;
}

/** Openers before anything has been asked. */
export const SUGGESTIONS = ['Why do you feel like this?', 'How was your week?', 'What was your best day?', 'When do you evolve?'];
