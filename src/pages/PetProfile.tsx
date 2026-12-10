import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CollectPet } from '../components/CollectPet';
import { FanWall } from '../components/FanWall';
import { useFanWall } from '../actions/useFanWall';
import { MoodStrip } from '../components/MoodStrip';
import { PetChat } from '../components/PetChat';
import { PetSvg } from '../components/PetSvg';
import { SeasonCard } from '../components/SeasonCard';
import { ShareSheet } from '../components/ShareSheet';
import { DemoBanner, ErrorBox } from '../components/States';
import { Button, Card, Chip, StatBar, Sticker } from '../components/ui';
import { useCandles, usePet, usePetHistory, useSolChange } from '../lib/data';
import { Sparkline } from '../components/Sparkline';
import { diaryEntries } from '../pet/diary';
import { fmtNum, fmtPct, fmtUsd, shortAddr, type TokenMarket } from '../pet/engine';
import { ACCESSORIES, MOOD_LABEL, MOOD_STAGE, SPECIES } from '../pet/species';
import { findPet } from '../season/board';
import { useSeason } from '../season/useSeason';
import './profile.css';

function PriceCard({ token, sample }: { token: TokenMarket; sample: boolean }) {
  const candles = useCandles(sample ? { ...token, poolAddress: undefined } : token);
  const closes = (candles.data ?? []).map((c) => c.close);
  const change = closes.length > 1 ? ((closes[closes.length - 1] - closes[0]) / closes[0]) * 100 : token.change24h;
  return (
    <Card className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="display" style={{ fontSize: 18 }}>
          LAST 24 HOURS
        </span>
        <Chip bg={change >= 0 ? 'var(--mint)' : 'var(--alarm)'}>{fmtPct(change)}</Chip>
      </div>
      {candles.loading ? (
        <div className="skeleton" style={{ height: 90 }} role="status" aria-label="Loading price chart" />
      ) : (
        <Sparkline values={closes} label={`Price over the last 24 hours, ${fmtPct(change)}`} />
      )}
      <span className="muted">Hourly closes{candles.demo ? ' (sample)' : ''} · Data by CoinGecko API</span>
    </Card>
  );
}

export function PetProfile() {
  const { address } = useParams();
  const { hash } = useLocation();
  const pet = usePet(address);
  const history = usePetHistory(pet.data, pet.demo);
  const sol = useSolChange();
  const fans = useFanWall(pet.data?.token.address, !pet.demo);
  const season = useSeason();
  const [sharing, setSharing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // /pet/{mint}#chat and #fans (where a Blink's thank-you points) jump to that section.
    if ((hash === '#chat' || hash === '#fans') && pet.data) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, pet.data]);

  // /pet/{mint}#share opens the share sheet as soon as the pet has loaded.
  const loaded = Boolean(pet.data);
  useEffect(() => {
    if (hash === '#share' && loaded) setSharing(true);
  }, [hash, loaded]);

  function closeShare() {
    setSharing(false);
    // Drop #share so a reload doesn't reopen the sheet.
    if (hash === '#share') navigate({ hash: '' }, { replace: true });
  }

  if (pet.loading) {
    return (
      <div className="container page" role="status">
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }
  if (!pet.data) {
    return (
      <div className="container page">
        <ErrorBox title="WE COULDN'T FIND THIS PET" body="This token has no market data on CoinGecko yet, or the address is wrong." onRetry={pet.reload} />
      </div>
    );
  }

  const p = pet.data;
  const t = p.token;
  const sp = SPECIES[p.species];
  const facts = [
    ['SPECIES', sp.name],
    ['STAGE', p.stage],
    ['AGE', `${p.ageDays} days`],
    ['HOLDERS', t.holders ? fmtNum(t.holders) : '—'],
    ['MCAP', fmtUsd(t.marketCapUsd)],
    ['TOKEN', shortAddr(t.address)],
  ];
  const stats = [
    { label: 'HEALTH', pct: p.stats.health, value: `Liq ${fmtUsd(t.liquidityUsd)}`, color: 'var(--mint)' },
    { label: 'HUNGER', pct: p.stats.hunger, value: `Vol ${fmtUsd(t.volume24h)}`, color: 'var(--pink)' },
    { label: 'MOOD', pct: p.stats.mood, value: `${fmtPct(t.change24h)} 24h`, color: 'var(--sky)' },
    { label: 'FAMILY', pct: p.stats.family, value: t.holdersChange24h != null ? `${fmtPct(t.holdersChange24h)}` : '—', color: 'var(--lilac)' },
    { label: 'ENERGY', pct: p.stats.energy, value: `${Math.round(p.stats.energy)}% buys`, color: 'var(--alarm)' },
  ];

  return (
    <div className="container page">
      {pet.demo && <DemoBanner>Showing a sample pet. Add a CoinGecko key to load this token live.</DemoBanner>}
      <div className="split">
        <section className="split__side profile__side" style={{ flexBasis: 380 }}>
          <Card dark style={{ boxShadow: '8px 8px 0 var(--orange)' }} className="stack profile__passport">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="display" style={{ color: 'var(--yellow)', fontSize: 20 }}>
                PET PASSPORT
              </span>
              <span className="muted">{shortAddr(t.address)}</span>
            </div>
            <div className="stage" style={{ height: 240, background: MOOD_STAGE[p.mood], borderColor: 'var(--paper)', margin: '14px 0' }}>
              <PetSvg species={p.species} mood={p.mood} accessory={p.accessory} size={180} title={`${p.name} the ${sp.name}`} />
            </div>
            <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, margin: 0 }}>
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt style={{ color: 'var(--yellow)', fontSize: 11, fontWeight: 700 }}>{k}</dt>
                  <dd style={{ margin: 0, fontWeight: 700 }}>{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card className="stack profile__stats" style={{ gap: 10 }}>
            <span className="display" style={{ fontSize: 18 }}>
              VITAL STATS
            </span>
            {stats.map((s) => (
              <StatBar key={s.label} label={s.label} pct={s.pct} value={s.value} color={s.color} />
            ))}
            <span className="muted">Data by CoinGecko API</span>
          </Card>
          <div className="profile__price">
            <PriceCard token={t} sample={pet.demo} />
          </div>
          <div className="profile__season">
            <SeasonCard history={history.data ?? null} fans={fans.wall} entry={season.demo ? null : findPet(season.data, t.address)} sample={pet.demo} />
          </div>
          <div className="profile__collect">
            <CollectPet pet={p} sample={pet.demo} />
          </div>
        </section>

        <section className="split__main profile__main">
          <div className="stack profile__head" style={{ gap: 10 }}>
            <div className="row" style={{ gap: 10 }}>
              <Sticker tilt={-2}>{sp.rarity.toUpperCase()}</Sticker>
              <Chip bg={MOOD_STAGE[p.mood]}>{MOOD_LABEL[p.mood]}</Chip>
              <Button size="sm" variant="primary" onClick={() => setSharing(true)} style={{ marginLeft: 'auto' }}>
                SHARE ON X
              </Button>
            </div>
            <h1 style={{ fontSize: 'clamp(44px, 6vw, 72px)' }}>{p.name.toUpperCase()}</h1>
            <p style={{ fontSize: 17 }}>
              ${t.symbol} · {t.name} · {sp.personality} <b>Move:</b> {sp.move}
            </p>
          </div>

          <div id="fans" className="profile__fans">
            <FanWall pet={p} sample={pet.demo} fans={fans} />
          </div>

          <div className="stack profile__diary" style={{ gap: 10 }}>
            <h2 style={{ fontSize: 24 }}>DIARY</h2>
            {history.data && <MoodStrip history={history.data} />}
            {diaryEntries(p, history.data ?? null).map((d, i) => (
              <div
                key={i}
                className="card card--shadow"
                style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 12, alignItems: 'center', padding: 10 }}
              >
                <span className="display" style={{ border: 'var(--border)', background: d.bg, textAlign: 'center', padding: 6, fontSize: 13 }}>
                  {d.when}
                </span>
                <span>
                  <b className="display" style={{ fontSize: 13 }}>
                    {d.tag}
                  </b>
                  <br />“{d.text}”
                </span>
              </div>
            ))}
          </div>

          <div className="stack profile__traits" style={{ gap: 10 }}>
            <h2 style={{ fontSize: 24 }}>TRAITS & ACCESSORIES</h2>
            <div className="row" style={{ gap: 8 }}>
              {p.traits.length ? (
                p.traits.map((tr) => (
                  <Chip key={tr} bg="var(--mint)">
                    {tr}
                  </Chip>
                ))
              ) : (
                <span className="muted">No traits earned yet.</span>
              )}
              {p.accessory && (
                <Chip bg={ACCESSORIES[p.accessory].fill === '#111111' ? 'var(--pink)' : ACCESSORIES[p.accessory].fill}>
                  Wearing: {ACCESSORIES[p.accessory].name}
                </Chip>
              )}
            </div>
          </div>

          <div className="profile__chat">
            <PetChat
              key={t.address}
              pet={p}
              history={history.data ?? null}
              solChange24h={sol.data ?? null}
              fans={fans.wall}
              seasonEntry={season.demo ? null : findPet(season.data, t.address)}
            />
          </div>
        </section>
      </div>
      {sharing && <ShareSheet pet={p} sample={pet.demo} onClose={closeShare} />}
    </div>
  );
}
