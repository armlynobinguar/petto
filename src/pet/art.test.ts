import { describe, expect, it } from 'vitest';
import { petArt } from './art';
import { SPECIES_LIST, type Mood } from './species';

const MOODS: Mood[] = ['thriving', 'happy', 'hungry', 'sick', 'critical', 'ghost'];

describe('petArt', () => {
  it('draws a head and a face for every species in every mood', () => {
    for (const s of SPECIES_LIST) {
      for (const mood of MOODS) {
        const art = petArt(s.id, { mood });
        expect(art.body.some((l) => l.d === s.head)).toBe(true);
        expect(art.body.length).toBeGreaterThanOrEqual(3);
        for (const l of art.body) expect(l.d).not.toBe('');
      }
    }
  });

  it('fades ghosts', () => {
    expect(petArt('puppo', { mood: 'ghost' }).opacity).toBeLessThan(1);
    expect(petArt('puppo', { mood: 'happy' }).opacity).toBe(1);
  });

  it('places hats on top of the head', () => {
    const art = petArt('kitto', { accessory: 'crown' });
    expect(art.accessory?.fill).toBe('#FFC83D');
    expect(art.accY).toBe(36);
    expect(petArt('kitto').accessory).toBeNull();
  });

  it('uses a custom colour only while the pet is well', () => {
    const head = (mood: Mood) => petArt('blobby', { mood, color: '#123456' }).body.find((l) => l.d === SPECIES_LIST.find((s) => s.id === 'blobby')!.head)!;
    expect(head('happy').fill).toBe('#123456');
    expect(head('sick').fill).not.toBe('#123456');
  });

  it('tags the eyes and the mouth in every mood, and nothing else', () => {
    for (const s of SPECIES_LIST) {
      for (const mood of MOODS) {
        const art = petArt(s.id, { mood });
        expect(art.body.some((l) => l.part === 'eyes')).toBe(true);
        expect(art.body.filter((l) => l.part === 'mouth')).toHaveLength(1);
        expect(art.body.find((l) => l.d === s.head)?.part).toBeUndefined();
      }
    }
  });
});
