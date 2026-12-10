import { Link } from 'react-router-dom';
import { fmtNum, fmtPct, shortAddr } from '../pet/engine';
import { MOOD_TONE } from '../pet/tone';
import { type PetEntry, type TrainerEntry } from '../season/board';
import { MIX_COLOR, MIX_ORDER, mixLabel, pointsMix } from '../season/mix';
import { gaveLine } from '../season/text';
import { PetSvg } from './PetSvg';
import './season.css';

const LABEL: Record<(typeof MIX_ORDER)[number], string> = { days: 'Good days', glow: 'Glow-up', milestones: 'Milestones', fans: 'Fans' };

/** Where points come from, as a four-colour bar. */
export function MixBar({ entry }: { entry: Pick<PetEntry, 'parts'> }) {
  const mix = pointsMix(entry.parts);
  return (
    <span className="mix" role="img" aria-label={`Points mix: ${mixLabel(mix)}`} title={mixLabel(mix)}>
      {mix.map((m) => (
        <span key={m.id} style={{ width: `${m.pct}%`, background: MIX_COLOR[m.id] }} />
      ))}
    </span>
  );
}

export function MixLegend() {
  return (
    <div className="mix-legend" aria-hidden="true">
      {MIX_ORDER.map((id) => (
        <span key={id}>
          <i style={{ background: MIX_COLOR[id] }} />
          {LABEL[id]}
        </span>
      ))}
    </div>
  );
}

/** The top three on a podium, first in the middle and tallest. */
export function Podium({ pets }: { pets: PetEntry[] }) {
  const top = pets.slice(0, 3);
  if (!top.length) return null;
  const order = [top[1], top[0], top[2]].filter(Boolean);
  const rankBg = ['var(--paper)', 'var(--gray)', 'var(--orange)'];
  return (
    <ol className="podium" aria-label="Top three pets">
      {order.map((p) => (
        <li key={p.mint} className={`podium__step${p.rank === 1 ? ' podium__step--one' : ''}`}>
          <Link to={`/pet/${p.mint}`} className="podium__link">
            <span className="podium__rank" style={{ background: rankBg[Math.min(2, p.rank - 1)] }} aria-label={`Rank ${p.rank}`}>
              {p.rank}
            </span>
            <span className="podium__pet" style={{ background: MOOD_TONE[p.mood] }}>
              <PetSvg species={p.species} mood={p.mood} accessory={p.accessory ?? (p.rank === 1 ? 'crown' : null)} size={p.rank === 1 ? 92 : 70} />
            </span>
            <b>{p.name}</b>
            <span className="label">${p.symbol}</span>
            <span className="num">{fmtNum(p.points)} pts</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** The pets board as compact rows. `compact` drops the points mix, for the Arena's sidebar. */
export function PetBoard({ pets, compact, highlight }: { pets: PetEntry[]; compact?: boolean; highlight?: string }) {
  if (!pets.length) return <p className="muted">No pets on the board yet.</p>;
  return (
    <ol className={`board${compact ? ' board--compact' : ''}`} aria-label="Season leaderboard for pets">
      {pets.map((p) => (
        <li key={p.mint} className={`board__row${p.mint === highlight ? ' board__row--me' : ''}`}>
          <span className="num board__rank" aria-label={`Rank ${p.rank}`}>
            {p.rank}
          </span>
          <span className="board__face" style={{ background: MOOD_TONE[p.mood] }} aria-hidden="true">
            <PetSvg species={p.species} mood={p.mood} accessory={p.accessory} size={46} />
          </span>
          <Link to={`/pet/${p.mint}`} className="board__name">
            <b>{p.name}</b>
            <small>
              ${p.symbol} · {p.stage}
              {!compact && p.changePct !== null ? ` · ${fmtPct(p.changePct)} season` : ''}
            </small>
          </Link>
          {!compact && <MixBar entry={p} />}
          <span className="num board__pts">{fmtNum(p.points)}</span>
        </li>
      ))}
    </ol>
  );
}

/** The trainers board: the wallets that did the most for their pets this season. */
export function TrainerBoard({ trainers, names, me }: { trainers: TrainerEntry[] | null; names: Map<string, string>; me?: string | null }) {
  if (trainers === null) return <p className="muted">Solana devnet is busy, so trainers will be back in a minute.</p>;
  if (!trainers.length) return <p className="muted">No trainers yet this season. Cheer, tip or collect a pet from its profile to be the first.</p>;
  return (
    <ol className="board board--trainers" aria-label="Season leaderboard for trainers">
      {trainers.map((t) => (
        <li key={t.wallet} className={`board__row${t.wallet === me ? ' board__row--me' : ''}`}>
          <span className="num board__rank" aria-label={`Rank ${t.rank}`}>
            {t.rank}
          </span>
          <span className="board__name">
            <a href={`https://explorer.solana.com/address/${t.wallet}?cluster=devnet`} target="_blank" rel="noreferrer">
              <b>{shortAddr(t.wallet)}</b>
            </a>
            {t.wallet === me && <b> (you)</b>}
            <small>
              {gaveLine(t)}
              {t.topPet && (
                <>
                  {' · backs '}
                  <Link to={`/pet/${t.topPet}`}>{names.get(t.topPet) ?? shortAddr(t.topPet)}</Link>
                </>
              )}
            </small>
          </span>
          <span className="num board__pts">{fmtNum(t.points)}</span>
        </li>
      ))}
    </ol>
  );
}
