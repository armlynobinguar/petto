import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { CollectPet } from '../components/CollectPet';
import { FanWall } from '../components/FanWall';
import { useFanWall } from '../actions/useFanWall';
import { MoodPreview } from '../components/MoodPreview';
import { MoodStrip } from '../components/MoodStrip';
import { PetChat } from '../components/PetChat';
import { PetSvg } from '../components/PetSvg';
import { SeasonCard } from '../components/SeasonCard';
import { ShareSheet } from '../components/ShareSheet';
import { DemoBanner, ErrorBox } from '../components/States';
import { Button, Card, Change, Chip, LinkButton, Meter, MoodBadge, Sticker } from '../components/ui';
import { useCandles, usePet, usePetHistory, useSolChange } from '../lib/data';
import { Sparkline } from '../components/Sparkline';
import { diaryEntries } from '../pet/diary';
import { fmtNum, fmtPct, fmtUsd, shortAddr, type TokenMarket } from '../pet/engine';
import { moodPlan } from '../pet/preview';
import { ACCESSORIES, SPECIES, type Mood } from '../pet/species';
import { MOOD_NAME, MOOD_TONE, sentenceCase } from '../pet/tone';
import { vitals } from '../pet/vitals';
import { findPet } from '../season/board';
import { useSeason } from '../season/useSeason';
import { usePetPoke } from '../components/usePetPoke';
import { petTitle, usePageTitle } from '../lib/title';
import { petErrorCopy } from '../lib/petError';
import './profile.css';
import { CoinGeckoCredit } from '../components/CoinGeckoCredit';

function PriceCard({ token, sample }: { token: TokenMarket; sample: boolean }) {
  const candles = useCandles(sample ? { ...token, poolAddress: undefined } : token);
  const closes = (candles.data ?? []).map((c) => c.close);
  // The chip quotes CoinGecko's 24h change, the same number as the Mood tile; the line is only the shape.
  // (First-to-last hourly close spans 23 hours and drifts from it.)
  const change = token.change24h;
  return (
    <Card flat className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 className="t-h3">Last 24 hours</h2>
        <Chip bg={change >= 0 ? 'var(--mint)' : 'var(--alarm)'}>{fmtPct(change)}</Chip>
      </div>
      {candles.loading ? (
        <div className="skeleton" style={{ height: 90 }} role="status" aria-label="Loading price chart" />
      ) : (
        <Sparkline values={closes} label={`Price over the last 24 hours, ${fmtPct(change)}`} />
      )}
      <span className="muted">
        Hourly closes{candles.demo ? ' (sample)' : ''} · <CoinGeckoCredit />
      </span>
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
  // A mood picked in the preview strip, shown on the big pet instead of today's.
  const [preview, setPreview] = useState<{ address: string; mood: Mood } | null>(null);
  const previewing = preview && preview.address === pet.data?.token.address && preview.mood !== pet.data.mood ? preview.mood : null;
  const shown = previewing ?? pet.data?.mood ?? 'happy';
  const poke = usePetPoke(shown);
  const plan = useMemo(() => (pet.data ? moodPlan(pet.data) : []), [pet.data]);
  usePageTitle(pet.data ? petTitle(pet.data.name, pet.data.token.symbol, pet.data.mood) : pet.loading ? null : 'Pet not found');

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
    const why = petErrorCopy(address, pet.error);
    return (
      <div className="container page">
        <ErrorBox title={why.title} body={why.body} onRetry={why.retry ? pet.reload : undefined} />
        <div className="row" style={{ justifyContent: 'center' }}>
          <LinkButton to="/">Hatch another token</LinkButton>
        </div>
      </div>
    );
  }

  const p = pet.data;
  const t = p.token;
  const sp = SPECIES[p.species];
  const facts = [
    ['Species', sp.name],
    ['Stage', p.stage],
    ['Age', `${p.ageDays} days`],
    ['Holders', t.holders ? fmtNum(t.holders) : '—'],
    ['Market cap', fmtUsd(t.marketCapUsd)],
    ['Token', shortAddr(t.address)],
  ];
  const seasonEntry = season.demo ? null : findPet(season.data, t.address);

  return (
    <div className="container page pet-page">
      {pet.demo && <DemoBanner>This is one of Petto's sample pets, with sample numbers. Paste a real token on the home page to meet its pet.</DemoBanner>}

      <header className="pet-head">
        <h1 className="t-h1">{p.name}</h1>
        <div className="row" style={{ gap: 6 }}>
          <Chip bg="var(--yellow)">${t.symbol}</Chip>
          <Chip>
            {sp.name} · {p.stage}
          </Chip>
          <Chip bg={sp.rarity === 'Common' ? undefined : 'var(--lilac)'}>{sp.rarity}</Chip>
          <MoodBadge mood={p.mood} filled />
        </div>
        <div className="pet-head__acts">
          <Button size="sm" onClick={() => setSharing(true)}>
            Share
          </Button>
          <a className="btn btn--sm btn--primary" href="#fans">
            {p.mood === 'ghost' ? 'Leave a flower' : `Cheer ${p.name}`}
          </a>
        </div>
      </header>

      <div className="pet-grid">
        <div className="pet-col">
          <div className="pet-hero stage" style={{ background: MOOD_TONE[shown] }}>
            <span className="pet-hero__tag">
              {previewing ? (
                <Button size="sm" onClick={() => setPreview(null)}>
                  ← Back to today
                </Button>
              ) : (
                <Sticker tilt={-3}>Day {fmtNum(p.ageDays)}</Sticker>
              )}
            </span>
            <div className="pet-hero__ground" aria-hidden="true" />
            <button type="button" className="pet-hero__pet" onClick={poke.poke} aria-label={`Pet ${p.name}`}>
              <PetSvg
                species={p.species}
                mood={shown}
                accessory={p.accessory}
                size={190}
                title={`${p.name} the ${sp.name}, ${previewing ? `previewing ${shown}` : p.mood}`}
                animated
                reacting={poke.reacting}
                reactionKey={poke.key}
              />
            </button>
            <span className="pet-hero__said" aria-live="polite">
              {poke.line && <span className="pet-hero__bubble">{poke.line}</span>}
            </span>
            <span className="pet-hero__move">
              {previewing ? `Preview: ${MOOD_NAME[shown].toLowerCase()}, not today's mood` : `${sp.personality.split('.')[0]} · ${sp.move}`}
            </span>
          </div>

          <div className="pet-moods">
            <MoodPreview pet={p} plan={plan} selected={shown} onSelect={(mood) => setPreview({ address: t.address, mood })} />
          </div>

          <div className="pet-chat">
            <PetChat key={t.address} pet={p} history={history.data ?? null} solChange24h={sol.data ?? null} fans={fans.wall} seasonEntry={seasonEntry} />
          </div>
        </div>

        <div className="pet-col">
          <section className="pet-vitals" aria-label="Vital stats">
            {vitals(p).map((v) => (
              <div key={v.id} className={`vital${v.id === 'energy' ? ' vital--wide' : ''}`}>
                <div className="vital__row">
                  <span className="label">{v.label}</span>
                  {v.change === null ? <span className="num">{v.value}</span> : <Change pct={v.change} suffix="24h" />}
                </div>
                <Meter label={`${v.label}: ${v.value}`} pct={v.pct} color={v.color} />
              </div>
            ))}
            <span className="muted vital--wide">
              <CoinGeckoCredit />
            </span>
          </section>

          <div className="pet-price">
            <PriceCard token={t} sample={pet.demo} />
          </div>

          <div className="stack pet-month">
            <Card flat className="stack" style={{ gap: 10 }}>
              <h2 className="t-h3">{p.name}'s month</h2>
              {history.data && <MoodStrip history={history.data} />}
              <ol className="diary">
                {diaryEntries(p, history.data ?? null).map((d, i) => (
                  <li key={i} className="diary__row">
                    <span className="diary__when" style={{ background: d.bg }}>
                      {sentenceCase(d.when)}
                    </span>
                    <span>
                      <b>{sentenceCase(d.tag)}</b> “{d.text}”
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div id="fans" className="pet-fans">
            <FanWall pet={p} sample={pet.demo} fans={fans} />
          </div>

          <div className="pet-traits">
            <Card flat className="stack" style={{ gap: 10 }}>
              <h2 className="t-h3">Passport</h2>
              <dl className="passport">
                {facts.map(([k, v]) => (
                  <div key={k}>
                    <dt className="label">{k}</dt>
                    <dd className="num">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="row" style={{ gap: 6 }}>
                {p.traits.map((tr) => (
                  <Chip key={tr} bg="var(--mint)">
                    {tr}
                  </Chip>
                ))}
                {p.accessory && (
                  <Chip bg={ACCESSORIES[p.accessory].fill === '#111111' ? 'var(--pink)' : ACCESSORIES[p.accessory].fill}>
                    Wearing: {ACCESSORIES[p.accessory].name}
                  </Chip>
                )}
                {!p.traits.length && !p.accessory && <span className="muted">No traits earned yet.</span>}
              </div>
            </Card>
          </div>

          <div className="pet-season">
            <SeasonCard history={history.data ?? null} fans={fans.wall} entry={seasonEntry} sample={pet.demo} />
          </div>
          <div className="pet-collect">
            <CollectPet pet={p} sample={pet.demo} />
          </div>
        </div>
      </div>
      {sharing && <ShareSheet pet={p} sample={pet.demo} onClose={closeShare} />}
    </div>
  );
}
