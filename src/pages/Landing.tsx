import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, LinkButton, MoodBadge, Sticker } from '../components/ui';
import { PetSvg } from '../components/PetSvg';
import { SPECIES_LIST, type AccessoryId, type Mood, type SpeciesId } from '../pet/species';
import { InstallExtension } from '../components/InstallExtension';
import { mintFromShare } from '../onboard/shared';
import './landing.css';
import { usePageTitle } from '../lib/title';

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

/** 24px line icons for the steps, in the dock's stroke style. */
const ICON = {
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  egg: 'M12 3c4 0 7 7 7 11a7 7 0 0 1-14 0c0-4 3-11 7-11z',
  chat: 'M4 5h16v11H9l-5 4z',
};

const STEPS = [
  { icon: ICON.link, title: 'Connect or paste', body: 'Link your wallet, or paste any Solana token address.', bg: 'var(--paper)', ic: 'var(--yellow)' },
  {
    icon: ICON.egg,
    title: 'Watch it hatch',
    body: 'Each token hatches into one of six species, picked from the token itself.',
    bg: 'var(--mint)',
    ic: 'var(--paper)',
  },
  {
    icon: ICON.chat,
    title: 'Keep it alive',
    body: 'Live market data drives its health, mood and growth. Chat with it, battle it, show it off.',
    bg: 'var(--pink)',
    ic: 'var(--paper)',
  },
];

// Eight cards: two even rows of four on desktops. Each opens the page where you can try it;
// the chat and the Blink open on BONK's pet, a token that is always live.
const BONK = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
const FEATURES: { title: string; body: string; bg: string; to: string }[] = [
  { title: 'My bag zoo', body: 'Your whole wallet, hatched into a zoo you can check in seconds.', bg: 'var(--paper)', to: '/zoo' },
  { title: 'Market weather', body: 'Sun, rain or storm in every habitat, based on the whole Solana market.', bg: 'var(--sky)', to: '/zoo' },
  { title: 'Pet battles', body: 'Challenge friends. The token that did better in 24h wins.', bg: 'var(--paper)', to: '/arena' },
  {
    title: 'Talk to your pet',
    body: 'Ask why it is sad. It explains its token in plain words, and shows the data it used.',
    bg: 'var(--mint)',
    to: `/pet/${BONK}#chat`,
  },
  { title: 'Season leaderboards', body: 'A new season every month. Good days, glow-ups and fans climb the board.', bg: 'var(--yellow)', to: '/season' },
  {
    title: 'Cheer it from X',
    body: 'Every shared pet is a Blink: cheer it, tip it or collect it as a live NFT, right from the post.',
    bg: 'var(--paper)',
    to: `/pet/${BONK}#fans`,
  },
  { title: 'The graveyard', body: 'Dead tokens become ghosts. Pay respects, learn the warning signs.', bg: 'var(--paper)', to: '/graveyard' },
  { title: 'Browser extension', body: 'Your pets in the toolbar, and a health check on every token page.', bg: 'var(--pink)', to: '/extension' },
];

export function Landing() {
  usePageTitle(null);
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
                  <PetSvg species={p.species} mood={p.mood} accessory={p.accessory} size={p.size} animated />
                  <MoodBadge mood={p.mood} filled />
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="how">
        <div className="container how__steps">
          <h2 className="sr-only">How it works</h2>
          {STEPS.map((st) => (
            <div key={st.title} className="card how__step" style={{ background: st.bg }}>
              <span className="how__icon" style={{ background: st.ic }} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  width="24"
                  height="24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                >
                  <path d={st.icon} />
                </svg>
              </span>
              <div className="stack" style={{ gap: 4 }}>
                <h3 className="t-h3">{st.title}</h3>
                <p style={{ fontSize: 15 }}>{st.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="species" className="container stack band" style={{ gap: 24 }}>
        <div className="section-title">
          <h2 className="band__title">Meet the pettos</h2>
          <span className="muted" style={{ fontWeight: 700 }}>
            Six species, picked from the token itself
          </span>
        </div>
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '180px', ['--gap' as string]: '14px' }}>
          {SPECIES_LIST.map((s) => (
            <div key={s.id} className="card card--flat stack species-card" style={{ gap: 6, padding: 0, overflow: 'hidden' }}>
              <div className="species-card__stage" style={{ background: s.stage }}>
                <PetSvg species={s.id} mood="happy" size={104} />
              </div>
              <div className="stack" style={{ gap: 4, padding: '8px 12px 12px' }}>
                <h3 className="t-h3">{s.name}</h3>
                <span className="label" style={{ color: 'var(--ink-2)' }}>
                  {s.rarity} · {s.hatchesFrom}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container stack band band--flush-top" style={{ gap: 24 }}>
        <h2 className="band__title">More than a pet</h2>
        <div className="grid-auto" style={{ ['--min' as string]: '260px', ['--gap' as string]: '14px' }}>
          {FEATURES.map((f) => (
            <Link key={f.title} to={f.to} className="card card--shadow feature" style={{ background: f.bg }}>
              <h3 className="t-h3" style={{ marginBottom: 6 }}>
                {f.title} <span aria-hidden="true">→</span>
              </h3>
              <p>{f.body}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="powered">
        <div className="container row band band--short" style={{ justifyContent: 'space-between', gap: 20 }}>
          <h2 className="t-h2">Powered by</h2>
          <div className="row" style={{ gap: 10 }}>
            <span className="chip powered__chip">Solana</span>
            <span className="chip powered__chip">CoinGecko API</span>
          </div>
          <p style={{ maxWidth: 420 }}>Live onchain market data from CoinGecko API. Pets, Blinks and tips on Solana.</p>
        </div>
      </section>

      <section className="container stack band band--tall" style={{ alignItems: 'center', gap: 22, textAlign: 'center' }}>
        <h2 className="t-display">Your bags are lonely.</h2>
        <LinkButton to="/zoo" variant="primary" size="lg">
          Hatch your zoo
        </LinkButton>
      </section>
    </div>
  );
}
