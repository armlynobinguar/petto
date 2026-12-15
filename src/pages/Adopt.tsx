import { useState, type FormEvent } from 'react';
import { HatchModal } from '../components/HatchModal';
import { EggSvg } from '../components/PetSvg';
import { DemoBanner, ErrorBox, NotTracked } from '../components/States';
import { Button, Chip, SectionTitle, Sticker } from '../components/ui';
import './adopt.css';
import { useHotEggs, useTokenLookup, type EggList } from '../lib/data';
import { fmtUsd, poolAgeHours, speciesFor, type TokenMarket } from '../pet/engine';
import { SPECIES } from '../pet/species';
import { usePageTitle } from '../lib/title';
import { CoinGeckoCredit } from '../components/CoinGeckoCredit';

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function age(t: TokenMarket) {
  const h = poolAgeHours(t);
  if (!Number.isFinite(h)) return '—';
  if (h < 1) return `${Math.max(1, Math.round(h * 60))}m old`;
  if (h < 48) return `${Math.round(h)}h old`;
  return `${Math.round(h / 24)}d old`;
}

function EggRow({ t, onHatch }: { t: TokenMarket; onHatch: () => void }) {
  const sp = SPECIES[speciesFor(t)];
  const early = poolAgeHours(t) < 1;
  return (
    <div className="card card--flat egg-row">
      <div className="stage egg-row__stage" style={{ background: sp.stage }}>
        <EggSvg color={sp.body} size={50} />
      </div>
      <div className="stack" style={{ gap: 3, minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <b className="t-h3" style={{ fontSize: 17 }}>
            ${t.symbol}
          </b>
          <Chip bg={sp.rarity === 'Common' ? 'var(--paper)' : sp.rarity === 'Legendary' ? 'var(--lilac)' : 'var(--sky)'}>{sp.rarity}</Chip>
          {early && <Chip bg="var(--gold)">Draggo chance</Chip>}
        </div>
        <span className="label">Likely a {sp.name}</span>
        <span className="muted" style={{ fontVariantNumeric: 'tabular-nums' }}>
          Pool {age(t)} · Liq {fmtUsd(t.liquidityUsd)} · Vol {fmtUsd(t.volume24h)}
        </span>
      </div>
      <Button variant="primary" size="sm" onClick={onHatch}>
        Hatch
      </Button>
    </div>
  );
}

const TABS: { id: EggList; label: string }[] = [
  { id: 'trending', label: 'Trending' },
  { id: 'new', label: 'Brand new' },
];

export function Adopt() {
  usePageTitle('Adopt an egg');
  const [list, setList] = useState<EggList>('trending');
  const eggs = useHotEggs(list);
  const [query, setQuery] = useState('');
  const [lookup, setLookup] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const found = useTokenLookup(lookup);
  const [hatching, setHatching] = useState<TokenMarket | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    setInvalid(!BASE58.test(q));
    if (BASE58.test(q)) setLookup(q);
  };

  return (
    <div className="container page">
      <div className="stack" style={{ gap: 8 }}>
        <Sticker tilt={-2}>Hatchery</Sticker>
        <h1 className="t-h1">Adopt an egg</h1>
      </div>

      <form onSubmit={submit} className="field" style={{ maxWidth: 640 }}>
        <label htmlFor="addr">Paste a Solana token address</label>
        <div className="egg-search">
          <input
            id="addr"
            placeholder="Token mint address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'addr-err' : undefined}
          />
          <Button type="submit" variant="dark" size="sm">
            Find
          </Button>
        </div>
        {invalid && (
          <span id="addr-err" className="muted" style={{ fontWeight: 700 }}>
            That doesn't look like a Solana address.
          </span>
        )}
      </form>

      {lookup && found.loading && <div className="skeleton" style={{ height: 90, maxWidth: 640 }} role="status" />}
      {lookup && !found.loading && found.data && (
        <div style={{ maxWidth: 640 }}>
          <EggRow t={found.data} onHatch={() => setHatching(found.data!)} />
        </div>
      )}
      {lookup && !found.loading && (found.error || found.data === null) && <NotTracked address={lookup} onBack={() => setLookup(null)} />}

      <SectionTitle title="Hot eggs" aside={list === 'new' ? 'Pools that just launched on Solana' : 'Trending Solana pools right now'} />
      <div role="tablist" aria-label="Egg lists" className="egg-tabs">
        {TABS.map((tab) => (
          <Button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            size="sm"
            aria-selected={list === tab.id}
            aria-controls="egg-panel"
            variant={list === tab.id ? 'dark' : 'light'}
            onClick={() => setList(tab.id)}
          >
            {tab.label}
          </Button>
        ))}
      </div>
      {eggs.demo && <DemoBanner>Live pools couldn't load right now, so these are sample eggs. Paste any mint above to hatch it live.</DemoBanner>}
      <div id="egg-panel" role="tabpanel" aria-labelledby={`tab-${list}`} className="stack" style={{ gap: 12 }}>
        {eggs.loading ? (
          <div className="stack" style={{ gap: 12 }} role="status">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 90 }} />
            ))}
          </div>
        ) : eggs.error ? (
          <ErrorBox title="No eggs right now" body="We couldn't load pools from CoinGecko." onRetry={eggs.reload} />
        ) : eggs.data!.length === 0 ? (
          <p>No eggs in this list right now. Try the other tab.</p>
        ) : (
          <div className="grid-auto" style={{ ['--min' as string]: 'min(420px, 100%)', ['--gap' as string]: '14px' }}>
            {eggs.data!.map((t) => (
              <EggRow key={t.address} t={t} onHatch={() => setHatching(t)} />
            ))}
          </div>
        )}
      </div>
      <span className="muted" style={{ fontWeight: 700 }}>
        Adopt within a pool's first hour for a 1% shot at a legendary Draggo. <CoinGeckoCredit />.
      </span>

      {hatching && <HatchModal token={hatching} onClose={() => setHatching(null)} />}
    </div>
  );
}
