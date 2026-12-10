import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';
import { ConnectButton } from '../wallet/ConnectButton';
import { useTour } from '../onboard/useTour';
import { Walkthrough } from './Walkthrough';
import { TabBar } from './TabBar';
import { Nudge } from './Nudge';
import { OfflineBar } from './OfflineBar';
import './layout.css';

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
          <span className="display" style={{ color: 'var(--yellow)', fontSize: 22 }}>
            PETTO
          </span>
          <span>
            Data by{' '}
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" style={{ color: 'var(--paper)' }}>
              CoinGecko API
            </a>{' '}
            · Built on Solana · Not financial advice. Pets are for fun.
          </span>
        </div>
      </footer>
      <TabBar />
      <Nudge pathname={pathname} touring={tour.open} />
      {tour.open && <Walkthrough onClose={tour.close} />}
    </div>
  );
}
