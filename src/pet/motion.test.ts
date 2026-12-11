import { describe, expect, it } from 'vitest';
import { MOTION, motionClass } from './motion';
import { MOOD_ORDER } from './tone';

describe('MOTION', () => {
  it('gives every mood its own idle loop and its own reaction', () => {
    const idles = MOOD_ORDER.map((m) => MOTION[m].idle);
    const reactions = MOOD_ORDER.map((m) => MOTION[m].reaction);
    expect(new Set(idles).size).toBe(MOOD_ORDER.length);
    expect(new Set(reactions).size).toBe(MOOD_ORDER.length);
  });

  it('moves happy pets faster than unwell ones', () => {
    expect(MOTION.thriving.period).toBeLessThan(MOTION.happy.period);
    expect(MOTION.happy.period).toBeLessThan(MOTION.critical.period);
  });

  it('only blinks with open eyes', () => {
    expect(MOOD_ORDER.filter((m) => MOTION[m].blink)).toEqual(['thriving', 'happy', 'hungry']);
  });

  it('keeps tap lines short enough for a bubble', () => {
    for (const m of MOOD_ORDER) expect(MOTION[m].reactionLine.length).toBeLessThanOrEqual(24);
  });

  it('finishes every reaction within a second', () => {
    for (const m of MOOD_ORDER) expect(MOTION[m].reactionMs).toBeLessThanOrEqual(1000);
  });
});

describe('motionClass', () => {
  it('names the idle loop and blinking', () => {
    expect(motionClass('happy')).toBe('pm pm--sway pm--blink');
    expect(motionClass('sick')).toBe('pm pm--shiver');
  });

  it('adds the reaction while it plays', () => {
    expect(motionClass('ghost', true)).toBe('pm pm--float pm--boo');
  });
});
