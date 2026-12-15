import { useRef, type CSSProperties, type KeyboardEvent } from 'react';
import type { Pet } from '../pet/engine';
import { distanceLabel, type MoodOption } from '../pet/preview';
import type { Mood } from '../pet/species';
import { MOOD_NAME, MOOD_TONE } from '../pet/tone';
import { PetSvg } from './PetSvg';
import './mood-preview.css';
import { CoinGeckoCredit } from './CoinGeckoCredit';

interface Props {
  pet: Pet;
  plan: MoodOption[];
  /** The mood being previewed on the hero; the pet's own mood when nothing is. */
  selected: Mood;
  onSelect: (mood: Mood) => void;
}

/**
 * Six small pets, one per mood, each saying how far away that mood is. Picking one shows its
 * pose on the big pet and lists what would have to change.
 */
export function MoodPreview({ pet, plan, selected, onSelect }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const picked = plan.find((o) => o.mood === selected) ?? plan.find((o) => o.current)!;

  // A radio group: arrows move the choice and the focus together, Home and End jump to the ends.
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const i = plan.findIndex((o) => o.mood === selected);
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: -i, End: plan.length - 1 - i };
    if (!(e.key in step)) return;
    e.preventDefault();
    const next = (i + step[e.key] + plan.length) % plan.length;
    onSelect(plan[next].mood);
    list.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <section className="mood-preview" aria-labelledby="mood-preview-title">
      <div className="mood-preview__head">
        <h2 id="mood-preview-title" className="t-h3">
          Every mood
        </h2>
        <span className="muted">Tap one to see {pet.name} in it</span>
      </div>

      <div ref={list} role="radiogroup" aria-labelledby="mood-preview-title" className="mood-preview__list" onKeyDown={onKey}>
        {plan.map((o) => (
          <button
            key={o.mood}
            type="button"
            role="radio"
            aria-checked={o.mood === selected}
            tabIndex={o.mood === selected ? 0 : -1}
            className={`mood-preview__item${o.current ? ' is-now' : ''}`}
            style={{ '--tone': MOOD_TONE[o.mood] } as CSSProperties}
            onClick={() => onSelect(o.mood)}
          >
            <PetSvg species={pet.species} mood={o.mood} accessory={pet.accessory} size={52} animated={o.mood === selected} />
            <span className="mood-preview__name">{MOOD_NAME[o.mood]}</span>
            <span className="mood-preview__far">{distanceLabel(o)}</span>
          </button>
        ))}
      </div>

      <div className="mood-preview__needs" aria-live="polite">
        {picked.current ? (
          <p>This is how {pet.name} feels right now. Pick another mood to see what would have to change.</p>
        ) : (
          <>
            <p>
              <b>
                To be {MOOD_NAME[picked.mood].toLowerCase()}, {pet.name} would need
              </b>
            </p>
            <ul>
              {picked.needs.map((n) => (
                <li key={n.field}>{n.text}</li>
              ))}
              {picked.orElse.map((t) => (
                <li key={t} className="mood-preview__or">
                  or {t}
                </li>
              ))}
            </ul>
          </>
        )}
        <span className="muted">
          From the same rules as the live pet · <CoinGeckoCredit />
        </span>
      </div>
    </section>
  );
}
