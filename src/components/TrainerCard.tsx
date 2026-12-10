import { useWallet } from '@solana/wallet-adapter-react';
import { fmtSol } from '../actions/tips';
import { fmtNum, shortAddr, type Pet } from '../pet/engine';
import { MOOD_TONE, sentenceCase } from '../pet/tone';
import { findTrainer, trainerFeed } from '../season/text';
import { useSeason } from '../season/useSeason';
import { ConnectButton } from '../wallet/ConnectButton';
import { PetSvg } from './PetSvg';
import { Card, LinkButton } from './ui';

/**
 * The trainer's ID card on the zoo: their top pet as a sticker avatar, four key numbers and a
 * short feed of what they did this season, all read from the season's trainers board.
 */
export function TrainerCard({ pets, top }: { pets: Pet[]; top: Pet | null }) {
  const { publicKey } = useWallet();
  const season = useSeason();
  const wallet = publicKey?.toBase58() ?? null;
  const board = season.data;
  // The sample board's wallets are made up, so only a live board can find you.
  const me = season.demo ? null : findTrainer(board?.trainers, wallet);
  const names = new Map((board?.pets ?? []).map((p) => [p.mint, p.name]));
  for (const p of pets) names.set(p.token.address, p.name);
  const feed = me ? trainerFeed(me, names) : [];

  return (
    <Card shadow className="stack trainer-card" style={{ gap: 14 }}>
      <div className="row" style={{ gap: 14, flexWrap: 'nowrap' }}>
        <span className="trainer-card__avatar" style={{ background: top ? MOOD_TONE[top.mood] : 'var(--pink)' }} aria-hidden="true">
          <PetSvg species={top?.species ?? 'blobby'} mood={top?.mood ?? 'happy'} accessory={top?.accessory} size={72} />
        </span>
        <div className="stack" style={{ gap: 2, minWidth: 0 }}>
          <h2 className="t-h3">{wallet ? shortAddr(wallet) : 'Trainer'}</h2>
          <span className="label" style={{ color: 'var(--ink-2)' }}>
            {board ? `${sentenceCase(board.season.label)} · ${board.season.month}` : 'This season'}
          </span>
        </div>
      </div>

      <dl className="trainer-card__keys">
        <div>
          <dd className="num">{fmtNum(pets.length)}</dd>
          <dt className="label">Pets</dt>
        </div>
        <div>
          <dd className="num">{me ? `#${me.rank}` : '—'}</dd>
          <dt className="label">Season rank</dt>
        </div>
        <div>
          <dd className="num">{fmtNum(me?.cheers ?? 0)}</dd>
          <dt className="label">Cheers given</dt>
        </div>
        <div>
          <dd className="num">{me ? fmtSol(me.tippedLamports) : '0 SOL'}</dd>
          <dt className="label">Tipped</dt>
        </div>
      </dl>

      <div className="stack" style={{ gap: 6 }}>
        <h3 className="t-h3" style={{ fontSize: 16 }}>
          This season
        </h3>
        {!wallet ? (
          <>
            <span className="muted">Connect a wallet to see your rank, cheers and tips.</span>
            <ConnectButton size="sm" variant="dark" />
          </>
        ) : feed.length ? (
          <ul className="trainer-feed">
            {feed.map((l) => (
              <li key={l.text}>
                <span>{l.text}</span>
                {l.points !== null && <span className="num">+{fmtNum(l.points)} pts</span>}
              </li>
            ))}
            <li>
              <b>Total</b>
              <b className="num">{fmtNum(me!.points)} pts</b>
            </li>
          </ul>
        ) : (
          <>
            <span className="muted">
              {season.demo
                ? 'The live season board is napping, so your trainer stats will be back soon.'
                : 'Nothing yet. Cheer, tip or collect a pet to get on the board.'}
            </span>
            {top && (
              <LinkButton to={`/pet/${top.token.address}#fans`} size="sm">
                Cheer {top.name}
              </LinkButton>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
