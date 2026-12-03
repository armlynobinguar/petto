import { LinkButton, Sticker } from '../components/ui';
import { PetSvg } from '../components/PetSvg';
import { SPECIES_LIST } from '../pet/species';
import { InstallExtension } from '../components/InstallExtension';
import './landing.css';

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
      <section className="container hero">
        <div className="hero__copy">
          <Sticker tilt={-2}>BUILT ON SOLANA</Sticker>
          <h1 className="hero__title">YOUR TOKEN, ALIVE.</h1>
          <p className="hero__lead">
            Petto turns any Solana token into a pet. Volume feeds it, new holders cheer it up, and if liquidity drains, it gets sick. You see a token's health
            at a glance.
          </p>
          <div className="row" style={{ gap: 14 }}>
            <LinkButton to="/zoo" variant="primary" size="lg">
              HATCH YOUR ZOO
            </LinkButton>
            <InstallExtension compact />
          </div>
          <InstallExtension linksOnly />
        </div>
        <div className="hero__art">
          <PetSvg species="kitto" mood="thriving" size={320} color="#FF6B35" className="anim-bob" title="A thriving Petto" />
          <span className="hero__tag hero__tag--tl" aria-hidden="true">
            <Sticker bg="var(--paper)" color="var(--ink)" tilt={-4}>
              THRIVING
            </Sticker>
          </span>
          <span className="hero__tag hero__tag--br" aria-hidden="true">
            <Sticker tilt={3} color="var(--paper)">
              Vol $1.2M · +412 holders
            </Sticker>
          </span>
        </div>
      </section>

      <section id="how" className="how">
        <div className="container stack" style={{ gap: 28, padding: '64px 32px' }}>
          <h2 style={{ fontSize: 52, color: 'var(--yellow)' }}>HOW IT WORKS</h2>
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

      <section id="species" className="container stack" style={{ gap: 28, padding: '64px 32px' }}>
        <h2 style={{ fontSize: 52 }}>MEET THE PETTOS</h2>
        <div className="grid-auto" style={{ ['--min' as string]: '180px' }}>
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

      <section className="container stack" style={{ gap: 28, padding: '0 32px 64px' }}>
        <h2 style={{ fontSize: 52 }}>MORE THAN A PET</h2>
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
        <div className="container row" style={{ justifyContent: 'space-between', gap: 24, padding: '40px 32px' }}>
          <h2 style={{ fontSize: 34 }}>POWERED BY</h2>
          <div className="row" style={{ gap: 14 }}>
            <span className="card display">SOLANA</span>
            <span className="card display">COINGECKO API</span>
          </div>
          <p style={{ maxWidth: 420 }}>Live onchain market data from CoinGecko API. Pets, Blinks and tips on Solana.</p>
        </div>
      </section>

      <section className="container stack" style={{ alignItems: 'center', gap: 24, padding: '80px 32px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(44px, 6vw, 80px)' }}>YOUR BAGS ARE LONELY.</h2>
        <LinkButton to="/zoo" variant="primary" size="lg">
          HATCH YOUR ZOO
        </LinkButton>
      </section>
    </div>
  );
}
