/**
 * How a pet moves in each mood. The drawing (pose.ts) says what the pet looks like; this says how
 * it idles, whether it blinks, how its effect moves, and what it does when someone taps it.
 *
 * Everything here is data, so the CSS (components/pet-motion.css), the tap reactions and the
 * tests all read the same table.
 */
import type { Mood } from './species';

export type Idle = 'bounce' | 'sway' | 'droop' | 'shiver' | 'faint' | 'float';
export type FxMotion = 'twinkle' | 'drip' | 'sweat' | 'halo';
export type Reaction = 'spin' | 'hop' | 'chomp' | 'sneeze' | 'flinch' | 'boo';

export interface Motion {
  /** The loop the whole pet runs while it sits there. */
  idle: Idle;
  /** Length of one idle loop in ms: happy pets move quickly, unwell ones slowly. */
  period: number;
  /** Open eyes blink; shut, squinting or crossed-out eyes don't. */
  blink: boolean;
  /** How the mood's effect (sparkle, drool, sweat, halo) moves, if the mood has one. */
  fx: FxMotion | null;
  /** What the pet does when tapped. */
  reaction: Reaction;
  /** How long the tap reaction lasts in ms. */
  reactionMs: number;
  /** What the pet says when tapped, short enough for a bubble. */
  reactionLine: string;
}

export const MOTION: Record<Mood, Motion> = {
  thriving: { idle: 'bounce', period: 900, blink: true, fx: 'twinkle', reaction: 'spin', reactionMs: 700, reactionLine: 'Wheee!' },
  happy: { idle: 'sway', period: 3000, blink: true, fx: null, reaction: 'hop', reactionMs: 600, reactionLine: 'Hehe, that tickles.' },
  hungry: { idle: 'droop', period: 3200, blink: true, fx: 'drip', reaction: 'chomp', reactionMs: 700, reactionLine: 'Is that a snack?' },
  sick: { idle: 'shiver', period: 2600, blink: false, fx: 'sweat', reaction: 'sneeze', reactionMs: 800, reactionLine: 'Achoo! …thanks.' },
  critical: { idle: 'faint', period: 4000, blink: false, fx: null, reaction: 'flinch', reactionMs: 600, reactionLine: '…still here.' },
  ghost: { idle: 'float', period: 3000, blink: false, fx: 'halo', reaction: 'boo', reactionMs: 900, reactionLine: 'Boo.' },
};

/** CSS classes for an animated pet: its mood's idle loop, plus the tap reaction while it plays. */
export function motionClass(mood: Mood, reacting = false): string {
  const m = MOTION[mood];
  return ['pm', `pm--${m.idle}`, m.blink && 'pm--blink', reacting && `pm--${m.reaction}`].filter(Boolean).join(' ');
}
