import { useMemo, useState } from 'react';
import { PetSvg } from '../components/PetSvg';
import { DemoBanner, LoadingPets } from '../components/States';
import { Button, Card, Sticker } from '../components/ui';
import { MOCK_LEADERBOARD } from '../data/mock';
import { useZoo } from '../lib/data';
import { fmtPct, fmtUsd, type Pet } from '../pet/engine';
import { MOOD_STAGE } from '../pet/species';
import { useWalletMints } from '../wallet/useWalletMints';

interface Round {
  name: string;
  a: string;
  b: string;
  winner: 'a' | 'b' | 'tie';
}

/** Three rounds on the last 24h; best of three wins. */
export function battle(a: Pet, b: Pet): { rounds: Round[]; winner: Pet | null } {
  const cmp = (x: number, y: number): Round['winner'] => (x > y ? 'a' : y > x ? 'b' : 'tie');
  const rounds: Round[] = [
    { name: 'PRICE 24H', a: fmtPct(a.token.change24h), b: fmtPct(b.token.change24h), winner: cmp(a.token.change24h, b.token.change24h) },
    { name: 'VOLUME', a: fmtUsd(a.token.volume24h), b: fmtUsd(b.token.volume24h), winner: cmp(a.token.volume24h, b.token.volume24h) },
    { name: 'BUY PRESSURE', a: `${Math.round(a.stats.energy)}%`, b: `${Math.round(b.stats.energy)}%`, winner: cmp(a.stats.energy, b.stats.energy) },
  ];
  const score = rounds.reduce((s, r) => s + (r.winner === 'a' ? 1 : r.winner === 'b' ? -1 : 0), 0);
  return { rounds, winner: score > 0 ? a : score < 0 ? b : null };
}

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
                      <div key={r.name} style={{ border: 'var(--border)', display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 150px minmax(0, 1fr)', textAlign: 'center' }}>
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
              SEASON 1 LEADERBOARD
            </div>
            <p style={{ marginTop: 6 }}>Resets 1 Jan · top 100 earn the Season 1 badge</p>
          </Card>
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'var(--yellow)' }}>
                  {['#', 'Trainer', 'Top pet', 'Pts'].map((h) => (
                    <th key={h} style={{ textAlign: h === 'Pts' ? 'right' : 'left', padding: 10, borderBottom: 'var(--border)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {MOCK_LEADERBOARD.map((r) => (
                  <tr key={r.rank}>
                    <td className="display" style={{ padding: 10, borderBottom: '2px solid var(--ink)' }}>
                      {r.rank}
                    </td>
                    <td style={{ padding: 10, borderBottom: '2px solid var(--ink)', fontWeight: 700 }}>{r.name}</td>
                    <td style={{ padding: 10, borderBottom: '2px solid var(--ink)' }}>{r.pet}</td>
                    <td style={{ padding: 10, borderBottom: '2px solid var(--ink)', textAlign: 'right', fontWeight: 700 }}>{r.pts.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <span className="muted" style={{ fontWeight: 700 }}>
            Leaderboard shows sample trainers until seasons go live.
          </span>
        </aside>
      </div>
    </div>
  );
}
