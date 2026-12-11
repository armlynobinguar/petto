import { Link } from 'react-router-dom';
import type { Pet } from '../pet/engine';
import { SPECIES } from '../pet/species';
import { MOOD_TONE } from '../pet/tone';
import { PetSvg } from './PetSvg';
import { TokenLogo } from './TokenLogo';
import { Change, MoodBadge } from './ui';

/** A zoo card, its stage in the pet's mood colour. */
export function PetCard({ pet }: { pet: Pet }) {
  return (
    <Link to={`/pet/${pet.token.address}`} className="pet-card" aria-label={`${pet.name}, $${pet.token.symbol}, ${pet.mood}`}>
      <div className="pet-card__stage" style={{ background: MOOD_TONE[pet.mood] }}>
        <PetSvg species={pet.species} mood={pet.mood} accessory={pet.accessory} size={92} animated className="pm-on-hover" />
        <span className="pet-card__logo">
          <TokenLogo src={pet.token.imageUrl} symbol={pet.token.symbol} />
        </span>
      </div>
      <div className="pet-card__info">
        <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
          <b className="pet-card__name">{pet.name}</b>
          <MoodBadge mood={pet.mood} />
        </div>
        <span className="label" style={{ color: 'var(--ink-2)' }}>
          ${pet.token.symbol} · {SPECIES[pet.species].name} · {pet.stage}
        </span>
        <Change pct={pet.token.change24h} suffix="24h" />
      </div>
    </Link>
  );
}
