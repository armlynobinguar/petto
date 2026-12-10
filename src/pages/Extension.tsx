import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { BrowserGrid, InstallExtension } from '../components/InstallExtension';
import { PetSvg } from '../components/PetSvg';
import { Card } from '../components/ui';

const STEPS = [
  { n: 1, title: 'PIN PETTO', body: 'Open the extensions menu (the puzzle piece in the toolbar) and pin Petto so your pets are one click away.' },
  {
    n: 2,
    title: 'SCROLL AS USUAL',
    body: 'A tiny pet appears next to every Solana mint and $TICKER that is a live token: on X, DEX Screener, Birdeye, Solscan, pump.fun, CoinGecko and GeckoTerminal. Hover it for its mood and stats.',
  },
  { n: 3, title: 'WATCH YOUR PETS', body: "Press WATCH on any pet's card, or paste a mint in the popup. The popup shows every pet you watch, live." },
];

/** Built and packed by `pnpm build` (scripts/build-extension.mjs --zip). */
export const EXTENSION_ZIP = '/petto-extension.zip';

const UNPACKED = [
  'Download petto-extension.zip below and unzip it. You get a folder called petto.',
  'Open chrome://extensions (or edge://extensions, brave://extensions) and turn on Developer mode, top right.',
  'Choose Load unpacked and pick the petto folder (the one with manifest.json inside).',
  'Open a token on GeckoTerminal, pump.fun or Solscan, or a post with a $TICKER on X: its pet is there.',
];

export function Extension() {
  // In-app links land on /extension#install; the router doesn't scroll to hashes itself.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  return (
    <div className="container page">
      <div className="row" style={{ gap: 40 }}>
        <div className="stage" style={{ width: 220, height: 220, background: 'var(--mint)', boxShadow: 'var(--shadow-lg)', flex: 'none' }}>
          <PetSvg species="kitto" mood="thriving" color="#FF6B35" accessory="party" size={150} />
        </div>
        <div className="stack" style={{ gap: 14, flex: '1 1 400px' }}>
          <h1 style={{ fontSize: 'clamp(44px, 6vw, 72px)' }}>PETTO IN YOUR BROWSER</h1>
          <p style={{ fontSize: 19, lineHeight: 1.5 }}>
            Your pets in the toolbar, a live pet next to every Solana mint and $TICKER on X, and a pet health check on every token page you open.
          </p>
          <div>
            <InstallExtension />
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 32 }}>EVERY BROWSER</h2>
      <BrowserGrid />

      <h2 style={{ fontSize: 32 }}>LOAD IT UNPACKED TODAY</h2>
      <Card id="install" shadow className="stack" style={{ gap: 10 }}>
        <p style={{ lineHeight: 1.5 }}>Until the store listings are live, Chrome, Edge, Brave and Arc can run Petto from a download in under a minute:</p>
        <div>
          <a className="btn btn--primary" href={EXTENSION_ZIP} download="petto-extension.zip">
            DOWNLOAD PETTO-EXTENSION.ZIP
          </a>
        </div>
        <ol className="stack" style={{ gap: 6, margin: 0, paddingLeft: 22, lineHeight: 1.5, fontWeight: 700 }}>
          {UNPACKED.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="muted" style={{ lineHeight: 1.5 }}>
          Already loaded an older copy? Remove it first, or replace the folder and press the reload arrow on Petto's card. Chrome keeps the extension only while
          that folder stays where it is.
        </p>
      </Card>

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
        Privacy: Petto only runs on the sites above, and only sends the token mints it finds to playpetto.xyz. No browsing history is stored, and every site can
        be switched off from the popup. Market data from CoinGecko API.
      </div>
    </div>
  );
}
