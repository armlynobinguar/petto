import { useState } from 'react';
import { PetSvg } from '../components/PetSvg';
import { Button } from '../components/ui';
import { MOCK_GRAVES, type Grave } from '../data/mock';

const CAUSES = ['ALL', 'RUGGED', 'SLOW BLEED', 'ABANDONED'] as const;
const CAUSE_BG: Record<Grave['cause'], string> = { RUGGED: 'var(--alarm)', 'SLOW BLEED': 'var(--pink)', ABANDONED: 'var(--sky)' };

export function Graveyard() {
  const [filter, setFilter] = useState<(typeof CAUSES)[number]>('ALL');
  const [respects, setRespects] = useState<Record<string, number>>({});
  const graves = MOCK_GRAVES.filter((g) => filter === 'ALL' || g.cause === filter);

  return (
    <div className="graveyard" style={{ background: 'var(--ink)', color: 'var(--paper)', marginBottom: -48, paddingBottom: 48 }}>
      <div className="container page">
        <div className="stack" style={{ gap: 8 }}>
          <h1 style={{ fontSize: 'clamp(40px, 6vw, 64px)', color: 'var(--yellow)' }}>THE GRAVEYARD</h1>
          <p>Every pet whose token died. Pay your respects, and learn the warning signs.</p>
        </div>
        <div className="row" role="group" aria-label="Filter by cause" style={{ gap: 8 }}>
          {CAUSES.map((c) => (
            <Button key={c} size="sm" variant={filter === c ? 'primary' : 'light'} aria-pressed={filter === c} onClick={() => setFilter(c)}>
              {c}
            </Button>
          ))}
        </div>
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '220px' }}>
          {graves.map((g) => {
            const n = g.respects + (respects[g.pet] ?? 0);
            return (
              <article key={g.pet} style={{ border: '3px solid var(--paper)', background: '#1E1E2A' }}>
                <div
                  style={{
                    position: 'relative',
                    height: 230,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    borderBottom: '3px solid var(--paper)',
                  }}
                >
                  <svg viewBox="0 0 120 140" width="120" height="140" aria-hidden style={{ position: 'absolute', bottom: 0 }}>
                    <path d="M24 140 L24 60 Q24 22 60 22 Q96 22 96 60 L96 140 Z" fill="#55556A" stroke="#fff" strokeWidth="3" />
                    <path d="M44 62 h32 M60 48 v40" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                  <div style={{ position: 'relative', marginBottom: 70 }} className="anim-bob">
                    <PetSvg species={g.species} mood="ghost" size={120} title={`${g.pet}'s ghost`} />
                  </div>
                </div>
                <div className="stack" style={{ padding: 12, gap: 6 }}>
                  <h2 style={{ fontSize: 20 }}>{g.pet.toUpperCase()}</h2>
                  <span className="muted" style={{ fontWeight: 700 }}>
                    {g.ticker} · lived {g.lived} · peak {g.peak}
                  </span>
                  <span className="chip" style={{ background: CAUSE_BG[g.cause], alignSelf: 'flex-start', color: 'var(--ink)' }}>
                    {g.cause}
                  </span>
                  <em style={{ fontSize: 13 }}>“{g.epitaph}”</em>
                  <Button size="sm" onClick={() => setRespects((r) => ({ ...r, [g.pet]: (r[g.pet] ?? 0) + 1 }))} style={{ background: 'var(--yellow)' }}>
                    PAY RESPECTS · {n}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
        <span className="muted" style={{ fontWeight: 700 }}>
          Sample memorials shown. Live deaths will come from pools whose liquidity drained to zero.
        </span>
      </div>
    </div>
  );
}
