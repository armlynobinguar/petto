import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { defaultName, makePet, type TokenMarket } from '../pet/engine';
import { SPECIES } from '../pet/species';
import { MOOD_TONE } from '../pet/tone';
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
      className="sheet sheet--narrow"
      style={{
        background: step === 'reveal' ? 'var(--ink)' : 'var(--sun)',
        color: step === 'reveal' ? 'var(--paper)' : 'var(--ink)',
      }}
    >
      <div className="stack" style={{ alignItems: 'center', gap: 18, padding: 28, textAlign: 'center' }}>
        <div className="row" style={{ justifyContent: 'space-between', width: '100%' }}>
          <span className="chip" style={{ background: 'var(--yellow)', color: 'var(--ink)' }}>
            ${token.symbol} egg
          </span>
          <Button size="sm" onClick={() => dialog.current?.close()} aria-label="Close">
            ✕
          </Button>
        </div>

        {step === 'wobble' && (
          <>
            <EggSvg color={sp.body} size={200} className="anim-wobble" />
            <h2 className="t-h2">Something's moving…</h2>
          </>
        )}

        {step === 'crack' && (
          <>
            <EggSvg color={sp.body} size={200} cracked={taps > 0} className={taps > 1 ? 'anim-wobble' : undefined} />
            <Button variant="primary" size="lg" onClick={tap}>
              Tap to hatch!
            </Button>
            <span className="muted" style={{ fontWeight: 700 }}>
              {TAPS - taps} more {TAPS - taps === 1 ? 'tap' : 'taps'}
            </span>
          </>
        )}

        {step === 'reveal' && (
          <>
            <div className="stage" style={{ width: 230, height: 230, background: MOOD_TONE[pet.mood], borderColor: 'var(--paper)' }}>
              <PetSvg species={pet.species} mood={pet.mood} size={180} />
              <span style={{ position: 'absolute', top: 8, right: 8 }}>
                <Sticker bg="var(--sky)" color="var(--ink)" tilt={6}>
                  {sp.rarity}
                </Sticker>
              </span>
            </div>
            <h2 className="t-h1" style={{ color: 'var(--yellow)' }}>
              It's a {sp.name}!
            </h2>
            <p style={{ lineHeight: 1.5 }}>
              {sp.personality}
              <br />
              <b>{sp.move}</b>
            </p>
            <Button variant="primary" onClick={() => setStep('name')}>
              Name it
            </Button>
          </>
        )}

        {step === 'name' && (
          <>
            <div className="stage" style={{ width: 160, height: 160, background: MOOD_TONE[pet.mood] }}>
              <PetSvg species={pet.species} mood={pet.mood} size={120} />
            </div>
            <h2 className="t-h2">Name your {sp.name}</h2>
            <div className="field" style={{ width: '100%', textAlign: 'left' }}>
              <label htmlFor="pet-name">Pet name</label>
              <input id="pet-name" className="input" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <Button variant="primary" size="lg" block onClick={adopt}>
              Adopt {name.trim() || 'it'}
            </Button>
            <span className="muted">Saved on this device for now. Minting as a Solana NFT is coming next.</span>
          </>
        )}
      </div>
    </dialog>
  );
}
