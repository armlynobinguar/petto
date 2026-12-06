/**
 * The diary on a pet's profile: today's line, then the big moments of its month, newest first.
 * Until the history has loaded (or when there is none) it falls back to entries made from today's
 * data alone, as the diary did before pets had a memory.
 */
import { fmtPct, petSays, type Pet } from './engine';
import { dayLabel, type EventKind, type PetHistory } from './history';
import { MOOD_LABEL, MOOD_STAGE, SPECIES } from './species';

export interface DiaryEntry {
  /** "TODAY", "DEC 3" or, without a history, "DAY 12". */
  when: string;
  tag: string;
  text: string;
  bg: string;
}

const EVENT_BG: Record<EventKind, string> = {
  hatched: 'var(--paper)',
  'best-day': 'var(--mint)',
  'new-high': 'var(--mint)',
  'volume-record': 'var(--yellow)',
  evolved: 'var(--sky)',
  'holders-milestone': 'var(--lilac)',
  'worst-day': 'var(--alarm)',
  shrank: 'var(--pink)',
  'quiet-day': 'var(--paper)',
};

/** At most this many memories under today's line. */
export const DIARY_EVENTS = 5;

export function diaryEntries(pet: Pet, history: PetHistory | null): DiaryEntry[] {
  const today: DiaryEntry = {
    when: history?.days.length ? 'TODAY' : `DAY ${pet.ageDays}`,
    tag: MOOD_LABEL[pet.mood],
    text: petSays(pet),
    bg: MOOD_STAGE[pet.mood],
  };
  if (history?.days.length) {
    return [
      today,
      ...history.events.slice(0, DIARY_EVENTS).map((e) => ({ when: dayLabel(e.t).toUpperCase(), tag: e.tag, text: e.text, bg: EVENT_BG[e.kind] })),
    ];
  }

  const t = pet.token;
  const entries = [today];
  if (t.change24h > 25) entries.push({ when: `DAY ${pet.ageDays}`, tag: 'BIG DAY', text: `Up ${fmtPct(t.change24h)}! Fireworks!!`, bg: 'var(--mint)' });
  if (pet.stage !== 'Baby')
    entries.push({
      when: `DAY ${Math.max(1, Math.floor(pet.ageDays / 2))}`,
      tag: 'EVOLVED',
      text: `I grew into a ${pet.stage}. Feeling big.`,
      bg: 'var(--sky)',
    });
  entries.push({ when: 'DAY 1', tag: 'HATCHED', text: `Hello world! I'm a ${SPECIES[pet.species].name} and I'm ready.`, bg: 'var(--paper)' });
  return entries;
}
