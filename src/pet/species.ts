export type SpeciesId = 'puppo' | 'kitto' | 'froggo' | 'bunbun' | 'blobby' | 'draggo';
export type Mood = 'thriving' | 'happy' | 'hungry' | 'sick' | 'critical' | 'ghost';
export type Rarity = 'Common' | 'Uncommon' | 'Legendary';
export type AccessoryId = 'party' | 'cap' | 'crown' | 'collar' | 'shades';

type Point = [number, number];

/** Shape definition for one species, in a 120×120 coordinate space. */
export interface SpeciesShape {
  id: SpeciesId;
  name: string;
  rarity: Rarity;
  personality: string;
  quote: string;
  move: string;
  hatchesFrom: string;
  body: string;
  stage: string;
  back: string;
  backFill: string;
  ears: string;
  earsFill?: string;
  head: string;
  extra: string;
  extraFill: string;
  extraStroke: string;
  muzzle: string;
  muzzleFill: string;
  nose: string;
  noseFill: string;
  eyeL: Point;
  eyeR: Point;
  eyeR_: number;
  mouth: Point;
  mouthW: number;
  /** y of the top of the head, where hats sit */
  top: number;
  /** y of the neck, where collars sit */
  neck: number;
}

const round = 'M22 68 a38 36 0 1 0 76 0 a38 36 0 1 0 -76 0 Z';

export const SPECIES: Record<SpeciesId, SpeciesShape> = {
  puppo: {
    id: 'puppo',
    name: 'Puppo',
    rarity: 'Common',
    personality: 'Loyal hype-beast. Lives for volume spikes.',
    quote: 'MORE BUYS! MORE BUYS!',
    move: 'Zoomies — dances on any +20% hour',
    hatchesFrom: 'Dog-themed tokens',
    body: '#FF6B35',
    stage: '#7CF5C4',
    back: '',
    backFill: 'none',
    ears: '',
    head: round,
    extra: 'M30 42 Q12 68 28 82 Q40 64 42 44 Z M90 42 Q108 68 92 82 Q80 64 78 44 Z',
    extraFill: '#C8481F',
    extraStroke: '#111111',
    muzzle: 'M43 84 a17 12 0 1 0 34 0 a17 12 0 1 0 -34 0 Z',
    muzzleFill: '#FFFFFF',
    nose: 'M54 78 a6 4 0 1 0 12 0 a6 4 0 1 0 -12 0 Z',
    noseFill: '#111111',
    eyeL: [48, 62],
    eyeR: [72, 62],
    eyeR_: 5,
    mouth: [60, 90],
    mouthW: 6,
    top: 32,
    neck: 104,
  },
  kitto: {
    id: 'kitto',
    name: 'Kitto',
    rarity: 'Common',
    personality: 'Moody aristocrat. Unimpressed by small pumps.',
    quote: 'A 3% pump? How quaint.',
    move: 'Nine Lives — one extra revive when critical',
    hatchesFrom: 'Cat-themed tokens',
    body: '#B79CFF',
    stage: '#FFB8D9',
    back: '',
    backFill: 'none',
    ears: 'M28 50 L32 16 L54 36 Z M92 50 L88 16 L66 36 Z',
    head: 'M20 70 a40 36 0 1 0 80 0 a40 36 0 1 0 -80 0 Z',
    extra: 'M22 74 L40 76 M22 82 L40 80 M98 74 L80 76 M98 82 L80 80',
    extraFill: 'none',
    extraStroke: '#111111',
    muzzle: '',
    muzzleFill: 'none',
    nose: 'M57 74 L63 74 L60 78 Z',
    noseFill: '#FF6F98',
    eyeL: [48, 63],
    eyeR: [72, 63],
    eyeR_: 5,
    mouth: [60, 83],
    mouthW: 7,
    top: 36,
    neck: 106,
  },
  froggo: {
    id: 'froggo',
    name: 'Froggo',
    rarity: 'Uncommon',
    personality: 'Chill degen. Big swings make it happier.',
    quote: 'Ribbit. Buy the dip.',
    move: 'Leap — mood recovers 2× faster after dips',
    hatchesFrom: 'Frog-themed tokens',
    body: '#5BD67A',
    stage: '#9FD8FF',
    back: '',
    backFill: 'none',
    ears: 'M23 46 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 Z M67 46 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0 Z',
    head: 'M14 76 a46 32 0 1 0 92 0 a46 32 0 1 0 -92 0 Z',
    extra: 'M29 46 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 Z M73 46 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0 Z',
    extraFill: '#FFFFFF',
    extraStroke: '#111111',
    muzzle: '',
    muzzleFill: 'none',
    nose: '',
    noseFill: 'none',
    eyeL: [39, 46],
    eyeR: [83, 46],
    eyeR_: 4.5,
    mouth: [60, 84],
    mouthW: 16,
    top: 31,
    neck: 108,
  },
  bunbun: {
    id: 'bunbun',
    name: 'Bunbun',
    rarity: 'Uncommon',
    personality: 'Anxious sweetheart. Jumps at every big sell.',
    quote: 'Was that a whale?!',
    move: 'Burrow — hides during dumps, takes half damage',
    hatchesFrom: 'Cute and anime tokens',
    body: '#FFFFFF',
    stage: '#FFB8D9',
    back: '',
    backFill: 'none',
    ears: 'M35 30 a9 24 0 1 0 18 0 a9 24 0 1 0 -18 0 Z M67 30 a9 24 0 1 0 18 0 a9 24 0 1 0 -18 0 Z',
    head: 'M22 76 a38 32 0 1 0 76 0 a38 32 0 1 0 -76 0 Z',
    extra: 'M40 32 a4 13 0 1 0 8 0 a4 13 0 1 0 -8 0 Z M72 32 a4 13 0 1 0 8 0 a4 13 0 1 0 -8 0 Z',
    extraFill: '#FF8FB1',
    extraStroke: 'none',
    muzzle: '',
    muzzleFill: 'none',
    nose: 'M57 78 L63 78 L60 81 Z',
    noseFill: '#FF6F98',
    eyeL: [48, 70],
    eyeR: [72, 70],
    eyeR_: 5,
    mouth: [60, 87],
    mouthW: 6,
    top: 44,
    neck: 108,
  },
  blobby: {
    id: 'blobby',
    name: 'Blobby',
    rarity: 'Common',
    personality: 'Shapeshifter. Takes on its token’s colours.',
    quote: 'I can be anything.',
    move: 'Absorb — copies one trait from pets it battles',
    hatchesFrom: 'Any other token',
    body: '#9FD8FF',
    stage: '#FF9A8B',
    back: '',
    backFill: 'none',
    ears: '',
    head: 'M20 88 Q18 38 60 34 Q102 38 100 88 Q100 98 90 95 Q84 104 76 96 Q68 104 60 96 Q52 104 44 96 Q36 104 30 95 Q20 98 20 88 Z',
    extra: 'M32 54 a6 10 0 1 0 12 0 a6 10 0 1 0 -12 0 Z',
    extraFill: '#FFFFFF',
    extraStroke: 'none',
    muzzle: '',
    muzzleFill: 'none',
    nose: '',
    noseFill: 'none',
    eyeL: [48, 66],
    eyeR: [72, 66],
    eyeR_: 5,
    mouth: [60, 80],
    mouthW: 8,
    top: 34,
    neck: 100,
  },
  draggo: {
    id: 'draggo',
    name: 'Draggo',
    rarity: 'Legendary',
    personality: 'Legendary hoarder. Glows gold as holders grow.',
    quote: 'Mine. All mine.',
    move: 'Hoard — shrugs off one liquidity drain a week',
    hatchesFrom: '1% chance in a pool’s first hour',
    body: '#FFC83D',
    stage: '#2A2A2A',
    back: 'M24 60 L4 40 L10 64 L2 74 L26 76 Z M96 60 L116 40 L110 64 L118 74 L94 76 Z',
    backFill: '#FF6B35',
    ears: 'M40 36 L32 10 L52 30 Z M80 36 L88 10 L68 30 Z',
    earsFill: '#FFFFFF',
    head: round,
    extra: '',
    extraFill: 'none',
    extraStroke: '#111111',
    muzzle: 'M41 84 a19 12 0 1 0 38 0 a19 12 0 1 0 -38 0 Z',
    muzzleFill: '#FFE9A6',
    nose: 'M53 81 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 M63 81 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0',
    noseFill: '#111111',
    eyeL: [48, 64],
    eyeR: [72, 64],
    eyeR_: 5,
    mouth: [60, 90],
    mouthW: 6,
    top: 32,
    neck: 104,
  },
};

export const SPECIES_LIST: SpeciesShape[] = Object.values(SPECIES);

export const MOOD_STAGE: Record<Mood, string> = {
  thriving: '#7CF5C4',
  happy: '#9FD8FF',
  hungry: '#FFB8D9',
  sick: '#E9F2B8',
  critical: '#FF9A8B',
  ghost: '#DDDDDD',
};

export const MOOD_LABEL: Record<Mood, string> = {
  thriving: 'THRIVING',
  happy: 'HAPPY',
  hungry: 'HUNGRY',
  sick: 'SICK',
  critical: 'CRITICAL',
  ghost: 'GHOST',
};

/** Chip colour for each mood. */
export const MOOD_CHIP: Record<Mood, string> = {
  thriving: 'var(--mint)',
  happy: 'var(--mint)',
  hungry: 'var(--pink)',
  sick: 'var(--alarm)',
  critical: 'var(--alarm)',
  ghost: 'var(--gray)',
};

export const ACCESSORIES: Record<AccessoryId, { name: string; how: string; fill: string }> = {
  party: { name: 'Party hat', how: '1-month birthday', fill: '#9FD8FF' },
  cap: { name: 'Early bird cap', how: 'Bought in the first hour', fill: '#7CF5C4' },
  crown: { name: 'Gold crown', how: 'Reach Legend', fill: '#FFC83D' },
  collar: { name: 'Diamond collar', how: 'Held 30 days', fill: '#9FD8FF' },
  shades: { name: 'Whale shades', how: 'A top-10 holder joined', fill: '#111111' },
};
