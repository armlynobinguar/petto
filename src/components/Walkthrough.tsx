import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isPhoneOrTablet, isStandalone, readHints } from '../onboard/device';
import { markDone } from '../onboard/flags';
import { tourSteps, type TourAction } from '../onboard/steps';
import { sentenceCase } from '../pet/tone';
import { PetSvg } from './PetSvg';
import { InstallHelp } from './InstallHelp';
import { Button } from './ui';
import './walkthrough.css';

/**
 * The first-run walkthrough: four short cards, swipeable on phones. Closing
 * it at any point (✕, Esc, skip or an action) marks the tour as seen.
 */
export function Walkthrough({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const steps = useMemo(() => {
    const h = readHints();
    return tourSteps({ mobile: isPhoneOrTablet(h), standalone: isStandalone(h) });
  }, []);
  const [i, setI] = useState(0);
  const [installing, setInstalling] = useState(false);
  const step = steps[i];
  const last = i === steps.length - 1;
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const go = (n: number) => {
    setInstalling(false);
    setI(Math.max(0, Math.min(steps.length - 1, n)));
  };

  const finish = () => {
    markDone('tour');
    dialog.current?.close();
  };

  const act = (a: TourAction) => {
    if (a.to === 'install') return setInstalling(true);
    finish();
    if (a.to !== 'close') navigate(a.to);
  };

  return (
    <dialog
      ref={dialog}
      className="sheet walkthrough"
      onClose={() => {
        markDone('tour');
        onClose();
      }}
      aria-label="Welcome to Petto"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      }}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        if (start === null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
      }}
    >
      <div className="walkthrough__stage" style={{ background: step.bg }}>
        <PetSvg key={step.id} species={step.species} mood={step.mood} size={150} className="anim-bob" />
        <Button size="sm" className="walkthrough__close" onClick={finish} aria-label="Close the walkthrough">
          ✕
        </Button>
      </div>
      <div className="stack walkthrough__body" aria-live="polite">
        <span className="chip" style={{ alignSelf: 'flex-start', background: 'var(--sun)' }}>
          Step {i + 1} of {steps.length}
        </span>
        <h2 className="walkthrough__title">{sentenceCase(step.title)}</h2>
        <p style={{ lineHeight: 1.5 }}>{step.body}</p>

        {installing && <InstallHelp onInstalled={finish} />}

        {last && step.actions && (
          <div className="stack" style={{ gap: 10 }}>
            {step.actions.map((a, n) => (
              <Button key={a.label} variant={n === 0 ? 'primary' : 'light'} block onClick={() => act(a)}>
                {sentenceCase(a.label)}
              </Button>
            ))}
          </div>
        )}

        <div className="walkthrough__nav">
          <div className="walkthrough__dots" role="tablist" aria-label="Walkthrough steps">
            {steps.map((s, n) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={n === i}
                aria-label={`Step ${n + 1}: ${s.title.toLowerCase()}`}
                className={`walkthrough__dot${n === i ? ' is-active' : ''}`}
                onClick={() => go(n)}
              />
            ))}
          </div>
          <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
            {i > 0 && <Button onClick={() => go(i - 1)}>Back</Button>}
            {last ? (
              <Button variant="dark" onClick={finish}>
                Done
              </Button>
            ) : (
              <Button variant="dark" onClick={() => go(i + 1)} autoFocus>
                Next
              </Button>
            )}
          </div>
        </div>
        {!last && (
          <button type="button" className="walkthrough__skip" onClick={finish}>
            Skip the tour
          </button>
        )}
      </div>
    </dialog>
  );
}
