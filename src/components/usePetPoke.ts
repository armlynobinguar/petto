import { useCallback, useEffect, useRef, useState } from 'react';
import { MOTION } from '../pet/motion';
import type { Mood } from '../pet/species';

export interface Poke {
  /** True while the reaction plays. */
  reacting: boolean;
  /** Bumped on every tap, so a tap during a reaction plays it again from the start. */
  key: number;
  /** What the pet said on the last tap, kept until the reaction ends. */
  line: string | null;
  poke: () => void;
}

/** Tapping a pet: plays its mood's reaction once and shows its line for as long as it lasts. */
export function usePetPoke(mood: Mood): Poke {
  const [key, setKey] = useState(0);
  const [reacting, setReacting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const poke = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setKey((k) => k + 1);
    setReacting(true);
    // Keep the line up a little longer than the motion so it can be read.
    timer.current = setTimeout(() => setReacting(false), MOTION[mood].reactionMs + 1200);
  }, [mood]);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  // A new mood (a preview, fresh data) drops a reaction that belonged to the old one.
  useEffect(() => setReacting(false), [mood]);

  return { reacting, key, line: reacting ? MOTION[mood].reactionLine : null, poke };
}
