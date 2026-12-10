/**
 * One colour per mood, for the revamped badges, dots, stages and strips. Ink text passes 4.5:1 on
 * every one of them.
 *
 * MOOD_STAGE (species.ts) stays as it was: share cards, the NFT card and the extension draw with it.
 */
import type { Mood } from './species';

export const MOOD_TONE: Record<Mood, string> = {
  thriving: 'var(--mint)',
  happy: 'var(--sky)',
  hungry: 'var(--gold)',
  sick: 'var(--alarm)',
  critical: 'var(--orange)',
  ghost: 'var(--lilac)',
};

/** The same colours as hex, for places CSS variables can't reach (SVG files, canvas). */
export const MOOD_TONE_HEX: Record<Mood, string> = {
  thriving: '#7CF5C4',
  happy: '#9FD8FF',
  hungry: '#FFC83D',
  sick: '#FF9A8B',
  critical: '#FF6B35',
  ghost: '#B79CFF',
};

/** Sentence-case mood names for badges; stickers keep their capitals. */
export const MOOD_NAME: Record<Mood, string> = {
  thriving: 'Thriving',
  happy: 'Happy',
  hungry: 'Hungry',
  sick: 'Sick',
  critical: 'Critical',
  ghost: 'Ghost',
};

/** Best mood first. */
export const MOOD_ORDER: readonly Mood[] = ['thriving', 'happy', 'hungry', 'sick', 'critical', 'ghost'];

/** How many pets are in each mood, best mood first, leaving out moods nobody is in. */
export function moodCounts(moods: readonly Mood[]): { mood: Mood; count: number }[] {
  return MOOD_ORDER.map((mood) => ({ mood, count: moods.filter((m) => m === mood).length })).filter((c) => c.count > 0);
}

/** "4 happy", "1 hungry": the zoo's summary badges. */
export const moodCountLabel = ({ mood, count }: { mood: Mood; count: number }) => `${count} ${MOOD_NAME[mood].toLowerCase()}`;

/** Up, down or flat, for colouring a change. Changes under 0.05% round to 0.0%, so they read as flat. */
export function changeTone(pct: number | null | undefined): 'up' | 'down' | 'flat' {
  if (pct == null || !Number.isFinite(pct) || Math.abs(pct) < 0.05) return 'flat';
  return pct > 0 ? 'up' : 'down';
}

/** "BEST DAY" → "Best day", "DEC 6" → "Dec 6": older all-caps labels in the calmer sentence case. */
export function sentenceCase(s: string): string {
  const lower = s.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
