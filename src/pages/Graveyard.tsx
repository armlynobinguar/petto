import { useState } from 'react';
import { PetSvg } from '../components/PetSvg';
import { Button } from '../components/ui';
import { MOCK_GRAVES, type Grave } from '../data/mock';
import { fmtNum } from '../pet/engine';
import { sentenceCase } from '../pet/tone';
import { usePageTitle } from '../lib/title';
import { loadRespects, payRespects } from '../pet/respects';
import './graveyard.css';

const CAUSES = ['ALL', 'RUGGED', 'SLOW BLEED', 'ABANDONED'] as const;
const CAUSE_BG: Record<Grave['cause'], string> = { RUGGED: 'var(--alarm)', 'SLOW BLEED': 'var(--pink)', ABANDONED: 'var(--sky)' };

export function Graveyard() {
  usePageTitle('The graveyard');
  const [filter, setFilter] = useState<(typeof CAUSES)[number]>('ALL');
  // Graves this device has paid respects at: one each, remembered between visits.
  const [paid, setPaid] = useState<string[]>(loadRespects);
  const graves = MOCK_GRAVES.filter((g) => filter === 'ALL' || g.cause === filter);

  return (
    <div className="graveyard">
      <div className="container page">
        <div className="stack" style={{ gap: 8 }}>
          <h1 className="t-h1" style={{ color: 'var(--yellow)' }}>
            The graveyard
          </h1>
          <p>Every pet whose token died. Pay your respects, and learn the warning signs.</p>
        </div>
        <div className="grave-filter" role="group" aria-label="Filter by cause">
          {CAUSES.map((c) => (
            <button key={c} type="button" className={filter === c ? 'is-on' : undefined} aria-pressed={filter === c} onClick={() => setFilter(c)}>
              {sentenceCase(c)}
            </button>
          ))}
        </div>
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '300px' }}>
          {graves.map((g) => {
            const done = paid.includes(g.pet);
            const n = g.respects + (done ? 1 : 0);
            return (
              <article key={g.pet} className="grave">
                <div className="grave__plot">
                  <svg viewBox="0 0 120 140" width="120" height="140" aria-hidden style={{ position: 'absolute', bottom: 0 }}>
                    <path d="M24 140 L24 60 Q24 22 60 22 Q96 22 96 60 L96 140 Z" fill="#55556A" stroke="#fff" strokeWidth="3" />
                    <path d="M44 62 h32 M60 48 v40" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                  <div style={{ position: 'relative', marginBottom: 70 }} className="anim-bob">
                    <PetSvg species={g.species} mood="ghost" size={120} title={`${g.pet}'s ghost`} />
                  </div>
                </div>
                <div className="stack grave__body" style={{ padding: 12, gap: 6 }}>
                  <h2 className="t-h3">{g.pet}</h2>
                  <span className="muted" style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                    {g.ticker} · lived {g.lived} · peak {g.peak}
                  </span>
                  <span className="chip" style={{ background: CAUSE_BG[g.cause], alignSelf: 'flex-start', color: 'var(--ink)' }}>
                    {sentenceCase(g.cause)}
                  </span>
                  <em style={{ fontSize: 13 }}>“{g.epitaph}”</em>
                  <span className="muted grave__count" aria-live="polite">
                    {fmtNum(n)} {n === 1 ? 'respect' : 'respects'}
                  </span>
                  <Button size="sm" onClick={() => setPaid(payRespects(g.pet))} disabled={done} style={{ background: done ? 'var(--paper)' : 'var(--yellow)' }}>
                    {done ? 'Respects paid' : 'Pay respects'}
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
