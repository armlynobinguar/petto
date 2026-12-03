import { pose } from '../pet/pose';
import { SPECIES, type AccessoryId, type Mood, type SpeciesId } from '../pet/species';

interface Props {
  species: SpeciesId;
  mood?: Mood;
  size?: number;
  accessory?: AccessoryId | null;
  /** Override body colour, e.g. Blobby picking up its token's colour. */
  color?: string;
  title?: string;
  className?: string;
}

const STROKE = '#111111';

export function PetSvg({ species, mood = 'happy', size = 120, accessory, color, title, className }: Props) {
  const s = SPECIES[species];
  const shape = color && mood !== 'sick' && mood !== 'critical' && mood !== 'ghost' ? { ...s, body: color } : s;
  const p = pose(shape, mood, accessory);
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };

  return (
    <svg viewBox="-4 -30 128 162" width={size} height={size * (162 / 128)} className={className} {...a11y}>
      <g opacity={p.opacity}>
        {shape.back && <path d={shape.back} fill={shape.backFill} stroke={STROKE} strokeWidth={3} strokeLinejoin="round" />}
        {shape.ears && <path d={shape.ears} fill={p.earsFill} stroke={STROKE} strokeWidth={3} strokeLinejoin="round" />}
        <path d={shape.head} fill={p.body} stroke={STROKE} strokeWidth={3} strokeLinejoin="round" />
        {shape.extra && <path d={shape.extra} fill={shape.extraFill} stroke={shape.extraStroke} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />}
        {shape.muzzle && <path d={shape.muzzle} fill={shape.muzzleFill} stroke={STROKE} strokeWidth={3} />}
        {shape.nose && <path d={shape.nose} fill={shape.noseFill} stroke={STROKE} strokeWidth={2} strokeLinejoin="round" />}
        {p.eyesFill && <path d={p.eyesFill} fill={STROKE} />}
        {p.eyesStroke && <path d={p.eyesStroke} fill="none" stroke={STROKE} strokeWidth={3} strokeLinecap="round" />}
        {p.mouth && <path d={p.mouth} fill={p.mouthFill} stroke={STROKE} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />}
      </g>
      {p.acc && (
        <g transform={`translate(0 ${p.accY})`}>
          <path d={p.acc} fill={p.accFill} stroke={STROKE} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
      {p.fx && <path d={p.fx} fill={p.fxFill} stroke={mood === 'ghost' ? '#FFC83D' : STROKE} strokeWidth={mood === 'ghost' ? 4 : 2} strokeLinejoin="round" />}
    </svg>
  );
}

export function EggSvg({
  color = '#FFFFFF',
  size = 120,
  cracked = false,
  className,
}: {
  color?: string;
  size?: number;
  cracked?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 120 130" width={size} height={size * (130 / 120)} className={className} aria-hidden>
      <path d="M60 10 C90 10 102 60 102 80 C102 102 84 116 60 116 C36 116 18 102 18 80 C18 60 30 10 60 10 Z" fill={color} stroke={STROKE} strokeWidth={5} />
      <path
        d="M38 56 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M70 82 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M40 92 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0"
        fill="#FFFFFF"
        stroke={STROKE}
        strokeWidth={3}
      />
      {cracked && <path d="M22 72 L40 62 L50 76 L62 58 L74 72 L86 60 L100 70" fill="none" stroke={STROKE} strokeWidth={5} strokeLinejoin="round" />}
    </svg>
  );
}
