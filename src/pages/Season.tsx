import { useWallet } from '@solana/wallet-adapter-react';
import { PetSvg } from '../components/PetSvg';
import { PetBoard, TrainerBoard } from '../components/SeasonBoard';
import { DemoBanner, ErrorBox } from '../components/States';
import { Card, Chip, LinkButton, Sticker } from '../components/ui';
import { FAN_POINTS, DAY_POINTS, GLOW_MAX, GLOW_PER_PCT, MILESTONE_POINTS } from '../season/score';
import { daysLeft, endsLabel } from '../season/calendar';
import { useSeason } from '../season/useSeason';
import { MOOD_STAGE } from '../pet/species';

const RULES: [string, string][] = [
  ['GOOD DAYS', `Every day this month: thriving ${DAY_POINTS.thriving}, happy ${DAY_POINTS.happy}, hungry ${DAY_POINTS.hungry}, sick ${DAY_POINTS.sick}.`],
  ['GLOW-UP', `${GLOW_PER_PCT} points per % the price rose this season, up to ${GLOW_MAX}. A fall costs 1 point per %.`],
  [
    'MILESTONES',
    `Evolving +${MILESTONE_POINTS.evolved} (once a season), a new monthly high +${MILESTONE_POINTS['new-high']}, a holder party +${MILESTONE_POINTS['holders-milestone']}.`,
  ],
  ['FANS', `Each cheer +${FAN_POINTS.cheers}, tip +${FAN_POINTS.tips} and collect +${FAN_POINTS.collects}, checked on Solana devnet.`],
];

export function Season() {
  const board = useSeason();
  const { publicKey } = useWallet();
  const me = publicKey?.toBase58() ?? null;
  const b = board.data;
  const names = new Map((b?.pets ?? []).map((p) => [p.mint, `${p.name} ($${p.symbol})`]));
  const champ = b?.pets[0];

  return (
    <div className="container page">
      {board.demo && <DemoBanner>Showing a sample season. Add a CoinGecko key to rank live pets.</DemoBanner>}
      <div className="stack" style={{ gap: 8 }}>
        <div className="row" style={{ gap: 10 }}>
          <Sticker tilt={-2}>{b?.season.month ?? 'THIS MONTH'}</Sticker>
          {b && <Chip bg="var(--mint)">{`${daysLeft(b.season)} days left · ${endsLabel(b.season)}`}</Chip>}
        </div>
        <h1 style={{ fontSize: 'clamp(40px, 6vw, 72px)' }}>{b?.season.label ?? 'SEASON'} LEADERBOARDS</h1>
        <p style={{ fontSize: 17, maxWidth: 680 }}>
          Every month is a new season. Pets earn points for good days, glow-ups, milestones and fans; trainers earn points for every cheer, tip and collect they
          give. Everything resets on the 1st.
        </p>
      </div>

      {board.loading ? (
        <div className="skeleton" style={{ height: 420 }} role="status" aria-label="Loading the season board" />
      ) : !b ? (
        <ErrorBox title="THE BOARD IS NAPPING" body="We couldn't load this season's leaderboards. Try again in a minute." onRetry={board.reload} />
      ) : (
        <div className="split">
          <section className="split__main stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 28 }}>TOP PETS</h2>
            <PetBoard pets={b.pets} />
            <span className="muted">
              Today's trending Solana pets plus every pet a fan cheered this season · Data by CoinGecko API
              {board.updatedAt ? ` · updated ${new Date(board.updatedAt).toLocaleTimeString()}` : ''}
            </span>
          </section>

          <aside className="split__side stack" style={{ gap: 12 }}>
            {champ && (
              <Card dark style={{ boxShadow: '6px 6px 0 var(--orange)' }} className="stack">
                <span className="display" style={{ color: 'var(--yellow)', fontSize: 18 }}>
                  LEADING {b.season.label}
                </span>
                <div className="stage" style={{ height: 170, background: MOOD_STAGE[champ.mood], borderColor: 'var(--paper)', margin: '10px 0' }}>
                  <PetSvg
                    species={champ.species}
                    mood={champ.mood}
                    accessory={champ.accessory ?? 'crown'}
                    size={130}
                    title={`${champ.name}, leading the season`}
                  />
                </div>
                <b style={{ fontSize: 18 }}>
                  {champ.name} · ${champ.symbol}
                </b>
                <span>{champ.points.toLocaleString()} points</span>
              </Card>
            )}
            <h2 style={{ fontSize: 28 }}>TOP TRAINERS</h2>
            <TrainerBoard trainers={b.trainers} names={names} me={me} />
            <Card className="stack" style={{ gap: 8 }}>
              <span className="display" style={{ fontSize: 18 }}>
                HOW POINTS WORK
              </span>
              <dl className="stack" style={{ gap: 6, margin: 0 }}>
                {RULES.map(([k, v]) => (
                  <div key={k}>
                    <dt className="display" style={{ fontSize: 13 }}>
                      {k}
                    </dt>
                    <dd style={{ margin: 0 }}>{v}</dd>
                  </div>
                ))}
              </dl>
              <LinkButton to="/zoo" size="sm">
                CHEER A PET FROM YOUR ZOO
              </LinkButton>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
