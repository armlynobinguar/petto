import { BrowserGrid, InstallExtension } from '../components/InstallExtension';
import { PetSvg } from '../components/PetSvg';
import { Card } from '../components/ui';

const STEPS = [
  { n: 1, title: 'PIN PETTO', body: 'Open the extensions menu (the puzzle piece in the toolbar) and pin Petto so your pets are one click away.' },
  { n: 2, title: 'CONNECT A WALLET', body: 'Read-only. We hatch one pet per token you hold. Skip it to just browse.' },
  { n: 3, title: 'VISIT A TOKEN PAGE', body: "Open any Solana token on a DEX or explorer. Its pet pops up in the corner with a health check." },
];

export function Extension() {
  return (
    <div className="container page">
      <div className="row" style={{ gap: 40 }}>
        <div className="stage" style={{ width: 220, height: 220, background: 'var(--mint)', boxShadow: 'var(--shadow-lg)', flex: 'none' }}>
          <PetSvg species="kitto" mood="thriving" color="#FF6B35" accessory="party" size={150} />
        </div>
        <div className="stack" style={{ gap: 14, flex: '1 1 400px' }}>
          <h1 style={{ fontSize: 'clamp(44px, 6vw, 72px)' }}>PETTO IN YOUR BROWSER</h1>
          <p style={{ fontSize: 19, lineHeight: 1.5 }}>Your pets in the toolbar, and a pet health check on every Solana token page you visit.</p>
          <div>
            <InstallExtension />
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 32 }}>EVERY BROWSER</h2>
      <BrowserGrid />

      <h2 style={{ fontSize: 32 }}>AFTER YOU INSTALL</h2>
      <div className="grid-auto" style={{ ['--min' as string]: '260px' }}>
        {STEPS.map((s) => (
          <Card key={s.n} shadow className="stack" style={{ gap: 10 }}>
            <span className="display" style={{ fontSize: 44 }}>
              {s.n}
            </span>
            <h3 style={{ fontSize: 22 }}>{s.title}</h3>
            <p style={{ lineHeight: 1.5 }}>{s.body}</p>
          </Card>
        ))}
      </div>
      <div className="demo-banner" style={{ background: 'transparent' }}>
        Privacy: Petto only reads the token address on pages you visit. No browsing history is stored. Market data from CoinGecko API.
      </div>
    </div>
  );
}
