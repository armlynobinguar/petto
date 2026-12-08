import { useMemo, useState } from 'react';
import { PetSvg } from '../components/PetSvg';
import { DemoBanner, LoadingPets } from '../components/States';
import { PetBoard } from '../components/SeasonBoard';
import { Button, Card, LinkButton, Sticker } from '../components/ui';
import { useZoo } from '../lib/data';
import { battle } from '../pet/battle';
import type { Pet } from '../pet/engine';
import { MOOD_STAGE } from '../pet/species';
import { daysLeft, endsLabel } from '../season/calendar';
import { useSeason } from '../season/useSeason';
import { useWalletMints } from '../wallet/useWalletMints';

function Fighter({ pet, label }: { pet: Pet; label: string }) {
  return (
    <div className="stage stack" style={{ background: MOOD_STAGE[pet.mood], height: 260, gap: 6, padding: 10 }}>
      <PetSvg species={pet.species} mood={pet.mood} accessory={pet.accessory} size={150} />
      <span className="display" style={{ fontSize: 18 }}>
        {pet.name.toUpperCase()}
      </span>
      <span className="muted" style={{ fontWeight: 700 }}>
        ${pet.token.symbol} · {label}
      </span>
    </div>
  );
}

export function Arena() {
  const wallet = useWalletMints();
  const zoo = useZoo(wallet.mints);
  const season = useSeason();
  const pets = (zoo.data ?? []).filter((p) => p.mood !== 'ghost');
  const [ai, setAi] = useState(0);
  const [bi, setBi] = useState(1);
  const [fought, setFought] = useState(false);

  const a = pets[ai % Math.max(1, pets.length)];
  const b = pets[bi % Math.max(1, pets.length)];
  const result = useMemo(() => (a && b ? battle(a, b) : null), [a, b]);

  const newOpponent = () => {
    setFought(false);
    setBi((i) => {
      let n = (i + 1) % pets.length;
      if (n === ai % pets.length) n = (n + 1) % pets.length;
      return n;
    });
  };

  return (
    <div className="container page">
      {zoo.demo && <DemoBanner />}
      <div className="split">
        <section className="split__main">
          <div className="section-title">
            <h1 style={{ fontSize: 'clamp(40px, 6vw, 64px)' }}>PET BATTLE</h1>
            <span className="muted" style={{ fontWeight: 700 }}>
              The token that did better in the last 24h wins
            </span>
          </div>

          {zoo.loading ? (
            <LoadingPets count={2} />
          ) : pets.length < 2 ? (
            <Card shadow>You need at least two living pets to battle. Adopt another egg first.</Card>
          ) : (
            <Card shadow="lg" className="stack" style={{ gap: 18, padding: 22 }}>
              <div className="field" style={{ maxWidth: 320 }}>
                <label htmlFor="fighter">Your fighter</label>
                <select
                  id="fighter"
                  className="input"
                  value={ai % pets.length}
                  onChange={(e) => {
                    setAi(Number(e.target.value));
                    setFought(false);
                  }}
                >
                  {pets.map((p, i) => (
                    <option key={p.id} value={i}>
                      {p.name} (${p.token.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 70px minmax(0, 1fr)', alignItems: 'center', gap: 10 }}>
                <Fighter pet={a} label="you" />
                <span className="display" style={{ fontSize: 38, textAlign: 'center', transform: 'rotate(-8deg)' }}>
                  VS
                </span>
                <Fighter pet={b} label="opponent" />
              </div>

              {fought && result && (
                <>
                  <div className="stack" style={{ gap: 8 }}>
                    {result.rounds.map((r) => (
                      <div
                        key={r.name}
                        style={{ border: 'var(--border)', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 150px minmax(0, 1fr)', textAlign: 'center' }}
                      >
                        <span className="display" style={{ padding: 10, background: r.winner === 'a' ? 'var(--mint)' : 'var(--paper)' }}>
                          {r.a}
                        </span>
                        <span style={{ padding: 10, fontWeight: 700, fontSize: 13, borderLeft: 'var(--border)', borderRight: 'var(--border)' }}>{r.name}</span>
                        <span className="display" style={{ padding: 10, background: r.winner === 'b' ? 'var(--mint)' : 'var(--paper)' }}>
                          {r.b}
                        </span>
                      </div>
                    ))}
                  </div>
                  <Sticker tilt={-1} style={{ fontSize: 24, padding: '12px 18px', alignSelf: 'flex-start' }}>
                    {result.winner ? `${result.winner.name.toUpperCase()} WINS!` : "IT'S A DRAW"}
                  </Sticker>
                </>
              )}

              <div className="row" style={{ gap: 10 }}>
                <Button variant="primary" onClick={() => setFought(true)} disabled={fought}>
                  {fought ? 'BATTLE DONE' : 'FIGHT!'}
                </Button>
                <Button onClick={newOpponent}>NEW OPPONENT</Button>
              </div>
              <span className="muted">Data by CoinGecko API</span>
            </Card>
          )}
        </section>

        <aside className="split__side">
          <Card dark style={{ boxShadow: '6px 6px 0 var(--orange)' }}>
            <div className="display" style={{ color: 'var(--yellow)', fontSize: 20 }}>
              {season.data?.season.label ?? 'SEASON'} LEADERBOARD
            </div>
            <p style={{ marginTop: 6 }}>
              {season.data
                ? `${season.data.season.month} · ${daysLeft(season.data.season)} days left · ${endsLabel(season.data.season)}`
                : 'A new season every month'}
            </p>
          </Card>
          {season.loading ? (
            <div className="skeleton" style={{ height: 240 }} role="status" aria-label="Loading the season leaderboard" />
          ) : (
            <PetBoard pets={(season.data?.pets ?? []).slice(0, 5)} compact highlight={a?.id} />
          )}
          <span className="muted" style={{ fontWeight: 700 }}>
            {season.demo ? 'Sample season: add a CoinGecko key to rank live pets. ' : ''}Battles are for fun; season points come from a whole month of data.
          </span>
          <LinkButton to="/season" size="sm">
            FULL LEADERBOARDS
          </LinkButton>
        </aside>
      </div>
    </div>
  );
}
