import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { defaultName, makePet, type TokenMarket } from '../pet/engine';
import { MOOD_STAGE, SPECIES } from '../pet/species';
import { saveAdoption } from '../lib/adoptions';
import { EggSvg, PetSvg } from './PetSvg';
import { Button, Sticker } from './ui';

type Step = 'wobble' | 'crack' | 'reveal' | 'name';
const TAPS = 3;

/** Egg wobbles → tap to crack → species reveal → name & adopt. */
export function HatchModal({ token, onClose }: { token: TokenMarket; onClose: () => void }) {
  const pet = makePet(token);
  const sp = SPECIES[pet.species];
  const [step, setStep] = useState<Step>('wobble');
  const [taps, setTaps] = useState(0);
  const [name, setName] = useState(defaultName(token));
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    dialog.current?.showModal();
    const t = setTimeout(() => setStep('crack'), 1400);
    return () => clearTimeout(t);
  }, []);

  const tap = () => {
    const n = taps + 1;
    setTaps(n);
    if (n >= TAPS) setStep('reveal');
  };

  const adopt = () => {
    saveAdoption({ address: token.address, name: name.trim() || pet.name, at: Date.now() });
    dialog.current?.close();
    navigate(`/pet/${token.address}`);
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={`Hatch the $${token.symbol} egg`}
      style={{
        border: 'var(--border)',
        boxShadow: 'var(--shadow-lg)',
        padding: 0,
        width: 'min(440px, 92vw)',
        background: step === 'reveal' ? 'var(--ink)' : 'var(--yellow)',
        color: step === 'reveal' ? 'var(--paper)' : 'var(--ink)',
      }}
    >
      <div className="stack" style={{ alignItems: 'center', gap: 18, padding: 28, textAlign: 'center' }}>
        <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
          <span className="muted" style={{ fontWeight: 700 }}>
            ${token.symbol} egg
          </span>
          <Button size="sm" onClick={() => dialog.current?.close()} aria-label="Close">
            ✕
          </Button>
        </div>

        {step === 'wobble' && (
          <>
            <EggSvg color={sp.body} size={200} className="anim-wobble" />
            <h2 style={{ fontSize: 32 }}>SOMETHING'S MOVING…</h2>
          </>
        )}

        {step === 'crack' && (
          <>
            <EggSvg color={sp.body} size={200} cracked={taps > 0} className={taps > 1 ? 'anim-wobble' : undefined} />
            <Button variant="primary" size="lg" onClick={tap}>
              TAP TO HATCH!
            </Button>
            <span className="muted" style={{ fontWeight: 700 }}>
              {TAPS - taps} more {TAPS - taps === 1 ? 'tap' : 'taps'}
            </span>
          </>
        )}

        {step === 'reveal' && (
          <>
            <div className="stage" style={{ width: 230, height: 230, background: MOOD_STAGE[pet.mood], borderColor: 'var(--paper)' }}>
              <PetSvg species={pet.species} mood={pet.mood} size={180} />
              <span style={{ position: 'absolute', top: 8, right: 8 }}>
                <Sticker bg="var(--sky)" color="var(--ink)" tilt={6}>
                  {sp.rarity.toUpperCase()}
                </Sticker>
              </span>
            </div>
            <h2 style={{ fontSize: 36, color: 'var(--yellow)' }}>IT'S A {sp.name.toUpperCase()}!</h2>
            <p style={{ lineHeight: 1.5 }}>
              {sp.personality}
              <br />
              <b>{sp.move}</b>
            </p>
            <Button variant="primary" onClick={() => setStep('name')}>
              NAME IT
            </Button>
          </>
        )}

        {step === 'name' && (
          <>
            <div className="stage" style={{ width: 160, height: 160, background: MOOD_STAGE[pet.mood] }}>
              <PetSvg species={pet.species} mood={pet.mood} size={120} />
            </div>
            <h2 style={{ fontSize: 30 }}>NAME YOUR {sp.name.toUpperCase()}</h2>
            <div className="field" style={{ width: '100%', textAlign: 'left' }}>
              <label htmlFor="pet-name">Pet name</label>
              <input id="pet-name" className="input" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button variant="primary" size="lg" block onClick={adopt}>
              ADOPT {name.trim().toUpperCase() || 'IT'}
            </Button>
            <span className="muted">Saved on this device for now. Minting as a Solana NFT is coming next.</span>
          </>
        )}
      </div>
    </dialog>
  );
}
