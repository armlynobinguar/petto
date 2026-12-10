import { useState } from 'react';
import { promptInstall, useInstall } from '../onboard/install';
import { Button } from './ui';

/**
 * How to put Petto on the home screen, for this browser: a real install
 * button where the browser offers one, Safari's steps on iPhone and iPad,
 * and the browser menu everywhere else.
 */
export function InstallHelp({ onInstalled }: { onInstalled?: () => void }) {
  const way = useInstall();
  const [declined, setDeclined] = useState(false);

  if (way === 'installed') {
    return (
      <div className="card" style={{ background: 'var(--mint)', fontWeight: 700 }} role="status">
        Petto is on your home screen. Open it from there next time.
      </div>
    );
  }

  if (way === 'prompt') {
    return (
      <div className="stack" style={{ gap: 8 }}>
        <Button
          variant="primary"
          block
          onClick={async () => {
            const ok = await promptInstall();
            if (ok) onInstalled?.();
            else setDeclined(true);
          }}
        >
          INSTALL PETTO
        </Button>
        {declined && <span className="muted">No problem. You can install it later from your browser's menu.</span>}
      </div>
    );
  }

  if (way === 'ios') {
    return (
      <ol className="card install-steps">
        <li>
          Tap <b>Share</b> <ShareGlyph /> in the toolbar.
        </li>
        <li>
          Scroll down and tap <b>Add to Home Screen</b>.
        </li>
        <li>
          Tap <b>Add</b>. Petto opens full screen from there.
        </li>
      </ol>
    );
  }

  return (
    <ol className="card install-steps">
      <li>
        Open your browser's menu (<b>⋮</b> or <b>…</b>).
      </li>
      <li>
        Choose <b>Install app</b> or <b>Add to Home screen</b>.
      </li>
    </ol>
  );
}

/** iOS's share icon: a box with an arrow out of the top. */
function ShareGlyph() {
  return (
    <svg width="16" height="18" viewBox="0 0 16 18" aria-label="(the box with an arrow)" role="img" style={{ verticalAlign: '-3px' }}>
      <path d="M8 1v11M4 5l4-4 4 4M3 8H1v9h14V8h-2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
