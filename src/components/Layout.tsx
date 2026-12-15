import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { ConnectButton } from '../wallet/ConnectButton';
import { useTour } from '../onboard/useTour';
import { Walkthrough } from './Walkthrough';
import { TabBar } from './TabBar';
import { Nudge } from './Nudge';
import { OfflineBar } from './OfflineBar';
import './layout.css';
import { COINGECKO_URL } from '../lib/coingeckoCredit';

const NAV = [
  { to: '/zoo', label: 'My zoo' },
  { to: '/adopt', label: 'Adopt' },
  { to: '/arena', label: 'Arena' },
  { to: '/season', label: 'Season' },
  { to: '/graveyard', label: 'Graveyard' },
];

export function Layout() {
  const { pathname } = useLocation();
  const tour = useTour(pathname);
  return (
    <div className="layout">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand">
            PETTO
          </Link>
          <nav aria-label="Main" className="site-nav">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
          <ConnectButton size="sm" variant="dark" />
        </div>
      </header>
      <OfflineBar />
      <main id="main">
        <ErrorBoundary resetKey={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div className="site-footer__brand">
            <span className="sticker" style={{ fontSize: 18 }}>
              Petto
            </span>
            <span>Your token, alive.</span>
          </div>
          <nav aria-label="Footer" className="site-footer__links">
            <Link to="/extension">Browser extension</Link>
            <Link to="/season">Season</Link>
            <Link to="/graveyard">Graveyard</Link>
            <button type="button" className="site-footer__tour" onClick={tour.replay}>
              Take the tour
            </button>
          </nav>
          <p className="site-footer__fine">
            Data by{' '}
            <a href={COINGECKO_URL} target="_blank" rel="noreferrer">
              CoinGecko API
            </a>{' '}
            · Built on Solana · Not financial advice. Pets are for fun.
          </p>
        </div>
      </footer>
      <TabBar />
      <Nudge pathname={pathname} touring={tour.open} />
      {tour.open && <Walkthrough onClose={tour.close} />}
    </div>
  );
}
