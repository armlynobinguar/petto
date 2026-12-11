import type { CSSProperties } from 'react';
import { petArt, STROKE, type ArtLayer } from '../pet/art';
import { MOTION, motionClass } from '../pet/motion';
import type { AccessoryId, Mood, SpeciesId } from '../pet/species';
import './pet-motion.css';

interface Props {
  species: SpeciesId;
  mood?: Mood;
  size?: number;
  accessory?: AccessoryId | null;
  /** Override body colour, e.g. Blobby picking up its token's colour. */
  color?: string;
  title?: string;
  className?: string;
  /** Play the mood's idle loop, blinking and effect motion (off under reduced motion). */
  animated?: boolean;
  /** Play the mood's tap reaction once; change `reactionKey` to play it again. */
  reacting?: boolean;
  reactionKey?: number;
}

const Layer = ({ l }: { l: ArtLayer }) => (
  <path d={l.d} fill={l.fill} stroke={l.stroke} strokeWidth={l.strokeWidth || undefined} strokeLinejoin={l.linejoin} strokeLinecap={l.linecap} />
);

export function PetSvg({ species, mood = 'happy', size = 120, accessory, color, title, className, animated, reacting, reactionKey }: Props) {
  const art = petArt(species, { mood, accessory, color });
  const { x, y, w, h } = art.viewBox;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };
  const still = art.body.filter((l) => !l.part);
  const eyes = art.body.filter((l) => l.part === 'eyes');
  const mouth = art.body.filter((l) => l.part === 'mouth');

  const drawing = (
    <>
      <g opacity={art.opacity}>
        {still.map((l, i) => (
          <Layer key={i} l={l} />
        ))}
        <g className="pm__eyes">
          {eyes.map((l, i) => (
            <Layer key={i} l={l} />
          ))}
        </g>
        <g className="pm__mouth">
          {mouth.map((l, i) => (
            <Layer key={i} l={l} />
          ))}
        </g>
      </g>
      {art.accessory && (
        <g transform={`translate(0 ${art.accY})`}>
          <Layer l={art.accessory} />
        </g>
      )}
      {art.fx && (
        <g className="pm__fx">
          <Layer l={art.fx} />
        </g>
      )}
    </>
  );

  if (!animated && !reacting) {
    return (
      <svg viewBox={`${x} ${y} ${w} ${h}`} width={size} height={size * (h / w)} className={className} {...a11y}>
        {drawing}
      </svg>
    );
  }

  const m = MOTION[mood];
  const style = { '--pm-period': `${m.period}ms` } as CSSProperties;
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width={size} height={size * (h / w)} className={className} {...a11y}>
      <g className={animated ? motionClass(mood, reacting) : `pm pm--${m.reaction}`} data-fx={animated ? (m.fx ?? undefined) : undefined} style={style}>
        <g className="pm__react" key={reactionKey}>
          <g className="pm__idle">{drawing}</g>
        </g>
      </g>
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
