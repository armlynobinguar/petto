import { useMemo, useState } from 'react';
import { PetSvg } from '../components/PetSvg';
import { DemoBanner, LoadingPets } from '../components/States';
import { PetBoard } from '../components/SeasonBoard';
import { Button, Card, LinkButton, Sticker } from '../components/ui';
import { useZoo } from '../lib/data';
import { battle, leadLine, matchup, type MatchupRow } from '../pet/battle';
import type { Pet } from '../pet/engine';
import { MOOD_TONE, sentenceCase } from '../pet/tone';
import { daysLeft, endsLabel } from '../season/calendar';
import { useSeason } from '../season/useSeason';
import { useWalletMints } from '../wallet/useWalletMints';
import './arena.css';
import { usePageTitle } from '../lib/title';
import { CoinGeckoCredit } from '../components/CoinGeckoCredit';

function Fighter({ pet, label }: { pet: Pet; label: string }) {
  return (
    <div className="fighter" style={{ background: MOOD_TONE[pet.mood] }}>
      <PetSvg species={pet.species} mood={pet.mood} accessory={pet.accessory} size={130} />
      <b className="t-h3">{pet.name}</b>
      <span className="label">
        ${pet.token.symbol} · {label}
      </span>
    </div>
  );
}

/** One stat, mirrored: your pet's bar grows left from the label, the opponent's grows right. */
function MirrorRow({ row }: { row: MatchupRow }) {
  const fill = (down: boolean, side: 'a' | 'b') => (down ? 'var(--alarm)' : side === 'a' ? 'var(--mint)' : 'var(--sky)');
  return (
    <div className="mirror" role="group" aria-label={`${row.name}: you ${row.a}, opponent ${row.b}`}>
      <span className={`num${row.winner === 'a' ? ' mirror__lead' : ''}`}>{row.a}</span>
      <span className="mirror__bar mirror__bar--a">
        <span style={{ width: `${row.aPct}%`, background: fill(row.aDown, 'a') }} />
      </span>
      <em>{row.name}</em>
      <span className="mirror__bar">
        <span style={{ width: `${row.bPct}%`, background: fill(row.bDown, 'b') }} />
      </span>
      <span className={`num${row.winner === 'b' ? ' mirror__lead' : ''}`} style={{ textAlign: 'right' }}>
        {row.b}
      </span>
    </div>
  );
}

export function Arena() {
  usePageTitle('Pet battle');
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
  const rows = useMemo(() => (a && b ? matchup(a, b) : []), [a, b]);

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
            <h1 className="t-h1">Pet battle</h1>
            <span className="muted" style={{ fontWeight: 700 }}>
              The token that did better in the last 24h wins
            </span>
          </div>

          {zoo.loading ? (
            <LoadingPets count={2} />
          ) : pets.length < 2 || !a || !b ? (
            <Card shadow>You need at least two living pets to battle. Adopt another egg first.</Card>
          ) : (
            <Card shadow className="stack arena-card" style={{ gap: 18 }}>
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
              <div className="fight">
                <Fighter pet={a} label="you" />
                <span className="fight__vs" aria-hidden="true">
                  VS
                </span>
                <Fighter pet={b} label="opponent" />
              </div>

              <div className="stack" style={{ gap: 10 }}>
                {rows.map((r) => (
                  <MirrorRow key={r.name} row={r} />
                ))}
              </div>

              {fought && result && (
                <Sticker tilt={-2} bg="var(--orange)" color="var(--ink)" style={{ fontSize: 22, padding: '10px 16px', alignSelf: 'flex-start' }}>
                  {result.winner ? `${result.winner.name} wins!` : "It's a draw"}
                </Sticker>
              )}

              <div className="row" style={{ gap: 10 }}>
                <Button variant="primary" size="lg" onClick={() => setFought(true)} disabled={fought}>
                  {fought ? 'Battle done' : 'Fight!'}
                </Button>
                <Button onClick={newOpponent}>New opponent</Button>
                {!fought && (
                  <span className="sticker arena-lead" style={{ background: 'var(--ink)' }}>
                    {leadLine(a, b, rows)}
                  </span>
                )}
              </div>
              <span className="muted">
                Better last 24h wins, best of three · <CoinGeckoCredit />
              </span>
            </Card>
          )}
        </section>

        <aside className="split__side">
          <Card flat className="stack" style={{ gap: 4 }}>
            <h2 className="t-h3">{season.data ? sentenceCase(season.data.season.label) : 'Season'} leaderboard</h2>
            <span className="muted">
              {season.data
                ? `${season.data.season.month} · ${daysLeft(season.data.season)} days left · ${endsLabel(season.data.season)}`
                : 'A new season every month'}
            </span>
          </Card>
          {season.loading ? (
            <div className="skeleton" style={{ height: 240 }} role="status" aria-label="Loading the season leaderboard" />
          ) : (
            <PetBoard pets={(season.data?.pets ?? []).slice(0, 5)} compact highlight={a?.id} />
          )}
          <span className="muted" style={{ fontWeight: 700 }}>
            {season.demo ? "Sample season: the live board couldn't load. " : ''}Battles are for fun; season points come from a whole month of data.
          </span>
          <LinkButton to="/season" size="sm">
            Full leaderboards
          </LinkButton>
        </aside>
      </div>
    </div>
  );
}
