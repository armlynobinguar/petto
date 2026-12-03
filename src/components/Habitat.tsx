import type { Pet, Weather } from '../pet/engine';
import { PetSvg } from './PetSvg';

const SKY: Record<Weather, string> = { sunny: '#9FD8FF', rain: '#BFC9D9', storm: '#7D869C' };
const CLOUD: Record<Weather, string> = { sunny: '#FFFFFF', rain: '#E6E6E6', storm: '#9AA0AD' };

/** The pet's room: sky follows the Solana market, messes follow heavy selling, Zzz when nobody trades. */
export function Habitat({ pet, weather, height = 320, onClean }: { pet: Pet; weather: Weather; height?: number; onClean?: () => void }) {
  const t = pet.token;
  const messes = Math.min(3, Math.floor(t.sells24h / Math.max(1, t.buys24h)));
  const napping = t.volume24h < 5_000 && pet.mood !== 'ghost';

  return (
    <div
      className="stage"
      role="group"
      style={{ height, background: SKY[weather], alignItems: 'flex-end' }}
      aria-label={`${pet.name}'s habitat: ${weather}${napping ? ', napping' : ''}${messes ? `, ${messes} mess${messes > 1 ? 'es' : ''} to clean` : ''}`}
    >
      <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMin slice" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 140 }} aria-hidden>
        {weather === 'sunny' ? (
          <g transform="translate(330 50)">
            <circle r="20" fill="#FFE14D" stroke="#111" strokeWidth="3" />
            <path
              d="M0 -34 v8 M0 26 v8 M-34 0 h8 M26 0 h8 M-24 -24 l6 6 M18 18 l6 6 M24 -24 l-6 6 M-18 18 l-6 6"
              stroke="#111"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <>
            <path
              d="M40 60 a22 22 0 0 1 40 -12 a28 28 0 0 1 52 8 a18 18 0 0 1 4 36 h-92 a16 16 0 0 1 -4 -32 Z M240 50 a20 20 0 0 1 36 -10 a26 26 0 0 1 48 8 a16 16 0 0 1 4 32 h-84 a15 15 0 0 1 -4 -30 Z"
              fill={CLOUD[weather]}
              stroke="#111"
              strokeWidth="3"
            />
            <path d="M70 104 l-6 12 M110 108 l-6 12 M270 100 l-6 12 M310 108 l-6 12 M190 120 l-6 12" stroke="#111" strokeWidth="3" strokeLinecap="round" />
            {weather === 'storm' && (
              <path d="M196 70 l-14 30 h12 l-8 26 l24 -34 h-12 l8 -22 Z" fill="#FFE14D" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
            )}
          </>
        )}
      </svg>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 70, background: '#A8D672', borderTop: 'var(--border)' }} />
      <div style={{ position: 'relative', marginBottom: 26 }} className={pet.mood === 'thriving' ? 'anim-bob' : undefined}>
        <PetSvg
          species={pet.species}
          mood={napping ? 'happy' : pet.mood}
          accessory={pet.accessory}
          size={Math.min(190, height * 0.55)}
          title={`${pet.name}, ${pet.mood}`}
        />
      </div>
      {napping && (
        <span className="display" style={{ position: 'absolute', right: '30%', top: '35%', fontSize: 26, transform: 'rotate(-8deg)' }} aria-hidden="true">
          Z<small style={{ fontSize: 18 }}>z</small>
          <small style={{ fontSize: 13 }}>z</small>
        </span>
      )}
      {Array.from({ length: messes }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={onClean}
          aria-label="Clean up a mess"
          style={{
            position: 'absolute',
            bottom: 18 + (i % 2) * 8,
            left: `${10 + i * 26}%`,
            width: 48,
            height: 48,
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          <svg viewBox="0 0 40 36" width="38" height="34" aria-hidden>
            <path
              d="M4 32 Q2 22 12 21 Q8 13 16 10 Q16 2 24 4 Q26 12 22 14 Q32 14 30 22 Q38 24 36 32 Z"
              fill="#8B5A3C"
              stroke="#111"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ))}
    </div>
  );
}
