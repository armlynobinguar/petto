import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LinkButton } from './components/ui';
import { PetSvg } from './components/PetSvg';
import { Landing } from './pages/Landing';
import { PettoWalletProvider } from './wallet/WalletProvider';
import { usePageTitle } from './lib/title';

// The landing page ships in the main bundle; every other page loads on demand.
const named = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));
const Zoo = named(() => import('./pages/Zoo'), 'Zoo');
const PetProfile = named(() => import('./pages/PetProfile'), 'PetProfile');
const Adopt = named(() => import('./pages/Adopt'), 'Adopt');
const Arena = named(() => import('./pages/Arena'), 'Arena');
const Season = named(() => import('./pages/Season'), 'Season');
const Graveyard = named(() => import('./pages/Graveyard'), 'Graveyard');
const Extension = named(() => import('./pages/Extension'), 'Extension');
const Share = named(() => import('./pages/Share'), 'Share');

function PageLoading() {
  return (
    <div className="container page" role="status" aria-live="polite">
      <div className="skeleton" style={{ height: 320 }} />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

function NotFound() {
  usePageTitle('Page not found');
  return (
    <div className="container page" style={{ alignItems: 'center', textAlign: 'center' }}>
      <PetSvg species="blobby" mood="hungry" size={140} />
      <h1 className="t-h1">This page wandered off</h1>
      <LinkButton to="/" variant="primary">
        Go home
      </LinkButton>
    </div>
  );
}

const page = (el: React.ReactNode) => <Suspense fallback={<PageLoading />}>{el}</Suspense>;

export function App() {
  return (
    <PettoWalletProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="zoo" element={page(<Zoo />)} />
            <Route path="pet/:address" element={page(<PetProfile />)} />
            <Route path="adopt" element={page(<Adopt />)} />
            <Route path="arena" element={page(<Arena />)} />
            <Route path="season" element={page(<Season />)} />
            <Route path="graveyard" element={page(<Graveyard />)} />
            <Route path="extension" element={page(<Extension />)} />
            <Route path="share" element={page(<Share />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </PettoWalletProvider>
  );
}
