import { Link } from 'react-router-dom';
import { fmtNum, fmtPct, shortAddr } from '../pet/engine';
import { MOOD_STAGE } from '../pet/species';
import { medal, type PetEntry, type TrainerEntry } from '../season/board';
import { gaveLine, partsLine } from '../season/text';
import { PetSvg } from './PetSvg';

const cell = { padding: 10, borderBottom: '2px solid var(--ink)' } as const;
const head = (align: 'left' | 'right' = 'left') => ({ textAlign: align, padding: 10, borderBottom: 'var(--border)' }) as const;

/** The pets board. `compact` drops the breakdown, for the Arena's sidebar. */
export function PetBoard({ pets, compact, highlight }: { pets: PetEntry[]; compact?: boolean; highlight?: string }) {
  if (!pets.length) return <p className="muted">No pets on the board yet.</p>;
  return (
    <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <caption className="sr-only">Season leaderboard for pets: rank, pet, season move and points</caption>
        <thead>
          <tr style={{ background: 'var(--yellow)' }}>
            <th scope="col" style={head()}>
              #
            </th>
            <th scope="col" style={head()}>
              Pet
            </th>
            {!compact && (
              <th scope="col" style={head('right')}>
                Season
              </th>
            )}
            <th scope="col" style={head('right')}>
              Pts
            </th>
          </tr>
        </thead>
        <tbody>
          {pets.map((p) => (
            <tr key={p.mint} style={{ background: p.mint === highlight ? 'var(--mint)' : undefined }}>
              <td className="display" style={{ ...cell, fontSize: p.rank <= 3 ? 28 : 16, width: 52 }}>
                <span aria-label={`Rank ${p.rank}`}>{medal(p.rank)}</span>
              </td>
              <td style={cell}>
                <Link to={`/pet/${p.mint}`} className="row" style={{ gap: 8, color: 'inherit', textDecoration: 'none', flexWrap: 'nowrap' }}>
                  {!compact && (
                    <span style={{ background: MOOD_STAGE[p.mood], border: 'var(--border)', display: 'inline-flex', flexShrink: 0 }}>
                      <PetSvg species={p.species} mood={p.mood} accessory={p.accessory} size={44} />
                    </span>
                  )}
                  <span className="stack" style={{ gap: 2 }}>
                    <b>{p.name}</b>
                    <span className="muted" style={{ fontSize: 12 }}>
                      ${p.symbol} · {p.stage}
                    </span>
                    {!compact && (
                      <span className="muted" style={{ fontSize: 12 }}>
                        {partsLine(p) || 'No points yet'}
                      </span>
                    )}
                  </span>
                </Link>
              </td>
              {!compact && <td style={{ ...cell, textAlign: 'right', fontWeight: 700 }}>{p.changePct === null ? '—' : fmtPct(p.changePct)}</td>}
              <td className="display" style={{ ...cell, textAlign: 'right' }}>
                {fmtNum(p.points)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The trainers board: the wallets that did the most for their pets this season. */
export function TrainerBoard({ trainers, names, me }: { trainers: TrainerEntry[] | null; names: Map<string, string>; me?: string | null }) {
  if (trainers === null) return <p className="muted">Solana devnet is busy, so trainers will be back in a minute.</p>;
  if (!trainers.length) return <p className="muted">No trainers yet this season. Cheer, tip or collect a pet from its profile to be the first.</p>;
  return (
    <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
        <caption className="sr-only">Season leaderboard for trainers: rank, wallet, favourite pet, what they gave and points</caption>
        <thead>
          <tr style={{ background: 'var(--pink)' }}>
            <th scope="col" style={head()}>
              #
            </th>
            <th scope="col" style={head()}>
              Trainer
            </th>
            <th scope="col" style={head()}>
              Gave
            </th>
            <th scope="col" style={head('right')}>
              Pts
            </th>
          </tr>
        </thead>
        <tbody>
          {trainers.map((t) => (
            <tr key={t.wallet} style={{ background: t.wallet === me ? 'var(--mint)' : undefined }}>
              <td className="display" style={{ ...cell, width: 52, fontSize: t.rank <= 3 ? 28 : 16 }}>
                <span aria-label={`Rank ${t.rank}`}>{medal(t.rank)}</span>
              </td>
              <td style={cell}>
                <a
                  href={`https://explorer.solana.com/address/${t.wallet}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontWeight: 700, color: 'inherit' }}
                >
                  {shortAddr(t.wallet)}
                </a>
                {t.wallet === me && <b> (you)</b>}
                {t.topPet && (
                  <div className="muted" style={{ fontSize: 12 }}>
                    Backs{' '}
                    <Link to={`/pet/${t.topPet}`} style={{ color: 'inherit' }}>
                      {names.get(t.topPet) ?? shortAddr(t.topPet)}
                    </Link>
                  </div>
                )}
              </td>
              <td style={{ ...cell, fontSize: 13 }}>{gaveLine(t)}</td>
              <td className="display" style={{ ...cell, textAlign: 'right' }}>
                {fmtNum(t.points)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
