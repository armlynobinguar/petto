import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isPhoneOrTablet, readHints } from '../onboard/device';
import { isDone, markDone } from '../onboard/flags';
import { useInstall } from '../onboard/install';
import { pickNudge } from '../onboard/nudge';
import { InstallHelp } from './InstallHelp';
import { PetSvg } from './PetSvg';
import { Button } from './ui';

/** Only once someone is looking at pets, and after they've had a moment with them. */
const PAGES = /^\/(zoo|pet\/[^/]+)$/;
const DELAY_MS = 8000;

export function Nudge({ pathname, touring }: { pathname: string; touring: boolean }) {
  const install = useInstall();
  const [ready, setReady] = useState(false);
  const [closed, setClosed] = useState(() => ({ install: isDone('install'), extension: isDone('extension') }));
  const [open, setOpen] = useState(false);

  const onPage = PAGES.test(pathname);
  useEffect(() => {
    if (!onPage) return;
    const t = window.setTimeout(() => setReady(true), DELAY_MS);
    return () => window.clearTimeout(t);
  }, [onPage]);

  const mobile = isPhoneOrTablet(readHints());
  const which = ready && onPage ? pickNudge({ mobile, install, closed, touring }) : null;
  if (!which) return null;

  const close = () => {
    markDone(which);
    setClosed((c) => ({ ...c, [which]: true }));
  };

  return (
    <aside className="nudge card card--shadow" aria-label={which === 'install' ? 'Add Petto to your home screen' : 'Get the Petto browser extension'}>
      <div className="row" style={{ gap: 12, flexWrap: 'nowrap', alignItems: 'flex-start' }}>
        <PetSvg species={which === 'install' ? 'bunbun' : 'draggo'} mood="happy" size={54} />
        <div className="stack" style={{ gap: 6, flex: 1 }}>
          <b className="display" style={{ fontSize: 16 }}>
            {which === 'install' ? 'KEEP YOUR PETS ONE TAP AWAY' : 'SEE PETS WHERE YOU TRADE'}
          </b>
          <span style={{ fontSize: 14, lineHeight: 1.4 }}>
            {which === 'install'
              ? 'Add Petto to your home screen. It opens like an app, and you can share token links straight to it.'
              : 'The extension puts a live pet next to every token on X, DEX Screener, pump.fun and more.'}
          </span>
        </div>
        <Button size="sm" onClick={close} aria-label="Not now" style={{ minWidth: 44 }}>
          ✕
        </Button>
      </div>
      {which === 'install' ? (
        open ? (
          <InstallHelp onInstalled={close} />
        ) : (
          <Button variant="primary" block onClick={() => setOpen(true)}>
            ADD TO HOME SCREEN
          </Button>
        )
      ) : (
        <Link to="/extension" className="btn btn--primary btn--block" onClick={close}>
          GET THE EXTENSION
        </Link>
      )}
    </aside>
  );
}
