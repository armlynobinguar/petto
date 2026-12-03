import { useState, type FormEvent } from 'react';
import { HatchModal } from '../components/HatchModal';
import { EggSvg } from '../components/PetSvg';
import { DemoBanner, ErrorBox, NotTracked } from '../components/States';
import { Button, Chip, SectionTitle } from '../components/ui';
import { useHotEggs, useTokenLookup, type EggList } from '../lib/data';
import { fmtUsd, poolAgeHours, speciesFor, type TokenMarket } from '../pet/engine';
import { SPECIES } from '../pet/species';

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
    <div className="card card--shadow" style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr) auto', gap: 14, alignItems: 'center', padding: 10 }}>
      <div className="stage" style={{ height: 70, background: sp.stage }}>
        <EggSvg color={sp.body} size={50} />
      </div>
      <div className="stack" style={{ gap: 3, minWidth: 0 }}>
        <div className="row" style={{ gap: 6 }}>
          <span className="display" style={{ fontSize: 17 }}>
            ${t.symbol}
          </span>
          <Chip bg={sp.rarity === 'Common' ? 'var(--paper)' : 'var(--sky)'}>{sp.rarity.toUpperCase()}</Chip>
          {early && <Chip bg="var(--gold)">DRAGGO CHANCE</Chip>}
        </div>
        <span className="muted" style={{ fontWeight: 700 }}>
          Likely: {sp.name}
        </span>
        <span className="muted">
          Pool {age(t)} · Liq {fmtUsd(t.liquidityUsd)} · Vol {fmtUsd(t.volume24h)}
        </span>
      </div>
      <Button variant="primary" size="sm" onClick={onHatch}>
        HATCH
      </Button>
    </div>
  );
}

const TABS: { id: EggList; label: string }[] = [
  { id: 'trending', label: 'TRENDING' },
  { id: 'new', label: 'BRAND NEW' },
];

export function Adopt() {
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
      <h1 style={{ fontSize: 'clamp(40px, 6vw, 64px)' }}>ADOPT AN EGG</h1>

      <form onSubmit={submit} className="field" style={{ maxWidth: 640 }}>
        <label htmlFor="addr">Paste a Solana token address</label>
        <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
          <input
            id="addr"
            className="input"
            placeholder="Token mint address"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'addr-err' : undefined}
          />
          <Button type="submit" variant="dark">
            FIND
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

      <SectionTitle title="HOT EGGS" aside={list === 'new' ? 'Pools that just launched on Solana' : 'Trending Solana pools right now'} />
      <div role="tablist" aria-label="Egg lists" className="row" style={{ gap: 8 }}>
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
      {eggs.demo && <DemoBanner>Showing sample eggs. Add a CoinGecko key to see live pools.</DemoBanner>}
      <div id="egg-panel" role="tabpanel" aria-labelledby={`tab-${list}`} className="stack" style={{ gap: 12 }}>
        {eggs.loading ? (
          <div className="stack" style={{ gap: 12 }} role="status">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 90 }} />
            ))}
          </div>
        ) : eggs.error ? (
          <ErrorBox title="NO EGGS RIGHT NOW" body="We couldn't load pools from CoinGecko." onRetry={eggs.reload} />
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
        Adopt within a pool's first hour for a 1% shot at a legendary Draggo. Data by CoinGecko API.
      </span>

      {hatching && <HatchModal token={hatching} onClose={() => setHatching(null)} />}
    </div>
  );
}
