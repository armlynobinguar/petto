import { useWallet } from '@solana/wallet-adapter-react';
import { MixLegend, PetBoard, Podium, TrainerBoard } from '../components/SeasonBoard';
import { DemoBanner, ErrorBox } from '../components/States';
import { Card, Chip, LinkButton, Sticker } from '../components/ui';
import { FAN_POINTS, DAY_POINTS, GLOW_MAX, GLOW_PER_PCT, MILESTONE_POINTS } from '../season/score';
import { daysLeft, endsLabel } from '../season/calendar';
import { useSeason } from '../season/useSeason';
import { sentenceCase } from '../pet/tone';
import { MIX_COLOR, MIX_ORDER } from '../season/mix';
import { usePageTitle } from '../lib/title';
import { CoinGeckoCredit } from '../components/CoinGeckoCredit';

const RULES: [string, string][] = [
  ['Good days', `Every day this month: thriving ${DAY_POINTS.thriving}, happy ${DAY_POINTS.happy}, hungry ${DAY_POINTS.hungry}, sick ${DAY_POINTS.sick}.`],
  ['Glow-up', `${GLOW_PER_PCT} points per % the price rose this season, up to ${GLOW_MAX}. A fall costs 1 point per %.`],
  [
    'Milestones',
    `Evolving +${MILESTONE_POINTS.evolved} (once a season), a new monthly high +${MILESTONE_POINTS['new-high']}, a holder party +${MILESTONE_POINTS['holders-milestone']}.`,
  ],
  ['Fans', `Each cheer +${FAN_POINTS.cheers}, tip +${FAN_POINTS.tips} and collect +${FAN_POINTS.collects}, checked on Solana devnet.`],
];

export function Season() {
  const board = useSeason();
  const { publicKey } = useWallet();
  const me = publicKey?.toBase58() ?? null;
  const b = board.data;
  usePageTitle(`${b ? sentenceCase(b.season.label) : 'Season'} leaderboards`);
  const names = new Map((b?.pets ?? []).map((p) => [p.mint, `${p.name} ($${p.symbol})`]));

  return (
    <div className="container page">
      {board.demo && <DemoBanner>The live board couldn't load right now, so this is a sample season. Reload in a minute for the live one.</DemoBanner>}
      <div className="stack" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 10 }}>
          <Sticker tilt={-2}>{b?.season.month ?? 'This month'}</Sticker>
          {b && <Chip bg="var(--mint)">{`${daysLeft(b.season)} days left · ${endsLabel(b.season)}`}</Chip>}
        </div>
        <h1 className="t-h1">{b ? sentenceCase(b.season.label) : 'Season'} leaderboards</h1>
        <p style={{ fontSize: 17, maxWidth: 680 }}>
          Every month is a new season. Pets earn points for good days, glow-ups, milestones and fans; trainers earn points for every cheer, tip and collect they
          give. Everything resets on the 1st.
        </p>
      </div>

      {board.loading ? (
        <div className="skeleton" style={{ height: 420 }} role="status" aria-label="Loading the season board" />
      ) : !b ? (
        <ErrorBox title="The board is napping" body="We couldn't load this season's leaderboards. Try again in a minute." onRetry={board.reload} />
      ) : (
        <div className="split">
          <section className="split__main stack" style={{ gap: 14 }}>
            <Card shadow className="stack" style={{ gap: 14 }}>
              <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                <h2 className="t-h2">Top pets</h2>
                <span className="muted" style={{ fontWeight: 700 }}>
                  {b.pets.length} on the board
                </span>
              </div>
              <Podium pets={b.pets} />
              <PetBoard pets={b.pets.slice(3)} />
              <MixLegend />
            </Card>
            <span className="muted">
              Today's trending Solana pets plus every pet a fan cheered this season · <CoinGeckoCredit />
              {board.updatedAt ? ` · updated ${new Date(board.updatedAt).toLocaleTimeString()}` : ''}
            </span>
          </section>

          <aside className="split__side stack" style={{ gap: 14 }}>
            <Card flat className="stack" style={{ gap: 12 }}>
              <h2 className="t-h3">Top trainers</h2>
              <TrainerBoard trainers={b.trainers} names={names} me={me} />
            </Card>
            <Card flat className="stack" style={{ gap: 8 }}>
              <h2 className="t-h3">How points work</h2>
              <dl className="stack" style={{ gap: 8, margin: 0 }}>
                {RULES.map(([k, v], i) => (
                  <div key={k}>
                    <dt className="row" style={{ gap: 6, fontWeight: 700 }}>
                      <span className="dot" style={{ background: MIX_COLOR[MIX_ORDER[i]], borderRadius: 3 }} aria-hidden="true" />
                      {k}
                    </dt>
                    <dd style={{ margin: 0, fontSize: 14 }}>{v}</dd>
                  </div>
                ))}
              </dl>
              <LinkButton to="/zoo" size="sm">
                Cheer a pet from your zoo
              </LinkButton>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
