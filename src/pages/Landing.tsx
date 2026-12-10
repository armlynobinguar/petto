import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, LinkButton, MoodBadge, Sticker } from '../components/ui';
import { PetSvg } from '../components/PetSvg';
import { SPECIES_LIST, type AccessoryId, type Mood, type SpeciesId } from '../pet/species';
import { InstallExtension } from '../components/InstallExtension';
import { mintFromShare } from '../onboard/shared';
import './landing.css';

/** Three pets in three moods on one shelf, so the idea reads in a glance. */
const SHELF: { species: SpeciesId; mood: Mood; accessory?: AccessoryId; size: number }[] = [
  { species: 'kitto', mood: 'hungry', accessory: 'shades', size: 132 },
  { species: 'puppo', mood: 'thriving', accessory: 'crown', size: 168 },
  { species: 'froggo', mood: 'happy', accessory: 'cap', size: 132 },
];

/** The landing's main action: paste a mint (or a pump.fun, Solscan or Petto link) and its pet opens. */
function MintField() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [miss, setMiss] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const mint = mintFromShare({ text: draft, url: draft });
    if (mint) navigate(`/pet/${mint}`);
    else setMiss(true);
  };

  return (
    <form onSubmit={submit} className="mint-field-wrap" noValidate>
      <div className="mint-field">
        <label htmlFor="hero-mint" className="sr-only">
          Solana token address or link
        </label>
        <input
          id="hero-mint"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setMiss(false);
          }}
          placeholder="Paste a token mint or link"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={miss}
          aria-describedby={miss ? 'hero-mint-miss' : 'hero-mint-hint'}
        />
        <Button type="submit" variant="primary">
          Hatch it
        </Button>
      </div>
      {miss ? (
        <span id="hero-mint-miss" role="alert" className="label">
          That doesn't look like a Solana token. Paste its mint address, or a pump.fun or Solscan link.
        </span>
      ) : (
        <span id="hero-mint-hint" className="label">
          Any Solana token: a mint address, or a pump.fun, Solscan or Birdeye link.
        </span>
      )}
    </form>
  );
}

const STEPS = [
  { n: '01', title: 'CONNECT OR PASTE', body: 'Link your wallet, or paste any Solana token address.', bg: 'var(--paper)' },
  { n: '02', title: 'WATCH IT HATCH', body: 'Each token hatches into one of six species, picked from the token itself.', bg: 'var(--mint)' },
  { n: '03', title: 'KEEP IT ALIVE', body: 'Live market data drives its health, mood and growth. Feed it, battle it, show it off.', bg: 'var(--pink)' },
];

const FEATURES = [
  { title: 'MY BAG ZOO', body: 'Your whole wallet, hatched into a zoo you can check in seconds.', bg: 'var(--paper)' },
  { title: 'MARKET WEATHER', body: 'Sun, rain or storm in every habitat, based on the whole Solana market.', bg: 'var(--sky)' },
  { title: 'PET BATTLES', body: 'Challenge friends. The token that did better in 24h wins.', bg: 'var(--paper)' },
  { title: 'TALK TO YOUR PET', body: 'Ask why it is sad. It explains its token in plain words.', bg: 'var(--mint)' },
  { title: 'THE GRAVEYARD', body: 'Dead tokens become ghosts. Pay respects, learn the warning signs.', bg: 'var(--paper)' },
  { title: 'BROWSER EXTENSION', body: 'Your pets in the toolbar, and a health check on every token page.', bg: 'var(--pink)' },
];

export function Landing() {
  return (
    <div className="landing">
      <section className="hero-band">
        <div className="container hero">
        <div className="hero__copy">
          <Sticker tilt={-2}>Built on Solana</Sticker>
          <h1 className="hero__title">Your token, alive.</h1>
          <p className="hero__lead">
            Petto turns any Solana token into a pet. Volume feeds it, new holders cheer it up, and if liquidity drains, it gets sick. You see a token's health
            at a glance.
          </p>
          <MintField />
          <div className="row hero__more" style={{ gap: 12 }}>
            <LinkButton to="/zoo">Hatch my wallet's zoo</LinkButton>
            <InstallExtension compact />
          </div>
          <InstallExtension linksOnly />
        </div>
        <div className="hero__art stage" role="img" aria-label="Three Petto pets on a shelf: a hungry Kitto, a thriving Puppo and a happy Froggo">
          <span className="hero__tag">
            <Sticker tilt={-3}>Three tokens, three moods</Sticker>
          </span>
          <div className="hero__ground" aria-hidden="true" />
          <div className="hero__shelf" aria-hidden="true">
            {SHELF.map((p) => (
              <figure key={p.species} className={p.mood === 'thriving' ? 'hero__pet hero__pet--mid' : 'hero__pet'}>
                <PetSvg species={p.species} mood={p.mood} accessory={p.accessory} size={p.size} className={p.mood === 'thriving' ? 'anim-bob' : undefined} />
                <MoodBadge mood={p.mood} filled />
              </figure>
            ))}
          </div>
        </div>
        </div>
      </section>

      <section id="how" className="how">
        <div className="container stack band" style={{ gap: 28 }}>
          <h2 className="band__title" style={{ color: 'var(--yellow)' }}>
            HOW IT WORKS
          </h2>
          <div className="grid-auto" style={{ ['--min' as string]: '260px', ['--gap' as string]: '20px' }}>
            {STEPS.map((s) => (
              <div key={s.n} className="card" style={{ background: s.bg, borderColor: 'var(--paper)' }}>
                <div className="display" style={{ fontSize: 48 }}>
                  {s.n}
                </div>
                <h3 style={{ fontSize: 22, margin: '10px 0' }}>{s.title}</h3>
                <p style={{ lineHeight: 1.5 }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="species" className="container stack band" style={{ gap: 28 }}>
        <h2 className="band__title">MEET THE PETTOS</h2>
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '180px' }}>
          {SPECIES_LIST.map((s) => (
            <div key={s.id} className="card card--shadow stack" style={{ gap: 8 }}>
              <div className="stage" style={{ height: 170, background: s.stage }}>
                <PetSvg species={s.id} mood="happy" size={120} />
              </div>
              <h3 style={{ fontSize: 20 }}>{s.name.toUpperCase()}</h3>
              <span className="muted" style={{ fontWeight: 700 }}>
                {s.rarity} · {s.hatchesFrom}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="container stack band band--flush-top" style={{ gap: 28 }}>
        <h2 className="band__title">MORE THAN A PET</h2>
        <div className="grid-auto" style={{ ['--min' as string]: '260px' }}>
          {FEATURES.map((f) => (
            <div key={f.title} className="card" style={{ background: f.bg }}>
              <h3 style={{ fontSize: 22, marginBottom: 8 }}>{f.title}</h3>
              <p style={{ lineHeight: 1.5 }}>{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="powered">
        <div className="container row band band--short" style={{ justifyContent: 'space-between', gap: 24 }}>
          <h2 style={{ fontSize: 34 }}>POWERED BY</h2>
          <div className="row" style={{ gap: 14 }}>
            <span className="card display">SOLANA</span>
            <span className="card display">COINGECKO API</span>
          </div>
          <p style={{ maxWidth: 420 }}>Live onchain market data from CoinGecko API. Pets, Blinks and tips on Solana.</p>
        </div>
      </section>

      <section className="container stack band band--tall" style={{ alignItems: 'center', gap: 24, textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(44px, 6vw, 80px)' }}>YOUR BAGS ARE LONELY.</h2>
        <LinkButton to="/zoo" variant="primary" size="lg">
          HATCH YOUR ZOO
        </LinkButton>
      </section>
    </div>
  );
}
