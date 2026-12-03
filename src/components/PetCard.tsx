import { Link } from 'react-router-dom';
import { fmtUsd, type Pet } from '../pet/engine';
import { MOOD_LABEL, MOOD_STAGE, SPECIES } from '../pet/species';
import { PetSvg } from './PetSvg';
import { TokenLogo } from './TokenLogo';
import { Chip } from './ui';

export const MOOD_CHIP: Record<string, string> = {
  thriving: 'var(--mint)',
  happy: 'var(--mint)',
  hungry: 'var(--pink)',
  sick: 'var(--alarm)',
  critical: 'var(--alarm)',
  ghost: 'var(--gray)',
};

export function PetCard({ pet }: { pet: Pet }) {
  return (
    <Link to={`/pet/${pet.token.address}`} className="card card--shadow stack" style={{ gap: 8, textDecoration: 'none', padding: 10 }}>
      <div className="stage" style={{ height: 140, background: MOOD_STAGE[pet.mood] }}>
        <PetSvg species={pet.species} mood={pet.mood} accessory={pet.accessory} size={100} />
        <span style={{ position: 'absolute', top: 6, right: 6 }}>
          <TokenLogo src={pet.token.imageUrl} symbol={pet.token.symbol} />
        </span>
      </div>
      <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
        <span className="display" style={{ fontSize: 16 }}>
          {pet.name.toUpperCase()}
        </span>
        <Chip bg={MOOD_CHIP[pet.mood]}>{MOOD_LABEL[pet.mood]}</Chip>
      </div>
      <span className="muted">
        ${pet.token.symbol} · {SPECIES[pet.species].name} · {pet.stage}
      </span>
      <span className="muted">Liq {fmtUsd(pet.token.liquidityUsd)}</span>
    </Link>
  );
}
