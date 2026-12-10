import type { ReactNode } from 'react';
import { EggSvg, PetSvg } from './PetSvg';
import { Button, LinkButton } from './ui';

export function DemoBanner({ children }: { children?: ReactNode }) {
  return (
    <div className="demo-banner" role="status">
      {children ?? 'Showing sample pets. Connect a wallet (and add a CoinGecko key) to see your own tokens live.'}
    </div>
  );
}

export function LoadingPets({ label = 'Waking your pets up…', count = 6 }: { label?: string; count?: number }) {
  return (
    <div className="stack" style={{ gap: 16 }} role="status" aria-live="polite">
      <div className="row" style={{ gap: 12 }}>
        <EggSvg size={44} className="anim-wobble" />
        <span className="display" style={{ fontSize: 18 }}>
          {label}
        </span>
      </div>
      <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '190px' }}>
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="skeleton" style={{ height: 230 }} />
        ))}
      </div>
      <span className="muted" style={{ fontWeight: 700 }}>
        Fetching market data from CoinGecko API
      </span>
    </div>
  );
}

export function EmptyZoo() {
  return (
    <div className="card card--shadow stack" style={{ alignItems: 'center', gap: 16, padding: 40, textAlign: 'center' }}>
      <svg viewBox="0 0 120 130" width="130" height="140" aria-hidden>
        <path d="M60 10 C90 10 102 60 102 80 C102 102 84 116 60 116 C36 116 18 102 18 80 C18 60 30 10 60 10 Z" fill="#fff" stroke="#111" strokeWidth="5" />
        <path d="M44 70 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0 M68 70 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0" fill="#111" />
        <path d="M50 92 Q60 84 70 92" fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" />
      </svg>
      <h2 style={{ fontSize: 30 }}>YOUR ZOO IS EMPTY</h2>
      <p style={{ maxWidth: 420, lineHeight: 1.5 }}>
        This wallet holds no Solana tokens with a market yet. Adopt one from the trending eggs, no tokens needed.
      </p>
      <LinkButton to="/adopt" variant="primary">
        BROWSE HOT EGGS
      </LinkButton>
    </div>
  );
}

export function ErrorBox({ title, body, onRetry }: { title: string; body: string; onRetry?: () => void }) {
  return (
    <div
      className="card card--shadow stack"
      style={{ alignItems: 'center', gap: 14, padding: 32, textAlign: 'center', background: 'var(--paper)' }}
      role="alert"
    >
      <PetSvg species="froggo" mood="sick" size={110} />
      <h2 style={{ fontSize: 28 }}>{title}</h2>
      <p style={{ maxWidth: 460, lineHeight: 1.5 }}>{body}</p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry}>
          TRY AGAIN
        </Button>
      )}
    </div>
  );
}

export function NotTracked({ address, onBack }: { address: string; onBack: () => void }) {
  return (
    <div className="card card--shadow stack" style={{ alignItems: 'center', gap: 14, padding: 32, textAlign: 'center' }}>
      <svg viewBox="0 0 120 130" width="110" height="120" aria-hidden>
        <path
          d="M60 10 C90 10 102 60 102 80 C102 102 84 116 60 116 C36 116 18 102 18 80 C18 60 30 10 60 10 Z"
          fill="#ddd"
          stroke="#111"
          strokeWidth="5"
          strokeDasharray="10 7"
        />
        <path d="M50 54 Q50 42 60 42 Q72 42 72 54 Q72 62 62 66 L62 76 M62 88 v2" fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <h2 style={{ fontSize: 28 }}>WE CAN'T SEE THIS TOKEN YET</h2>
      <p style={{ maxWidth: 460, lineHeight: 1.5 }}>
        There's no market data for it on CoinGecko yet, usually because it has no pool or is brand new. The egg will wait.
      </p>
      <span className="chip">{address}</span>
      <Button onClick={onBack}>TRY ANOTHER ADDRESS</Button>
    </div>
  );
}
