import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { LinkButton } from './components/ui';
import { PetSvg } from './components/PetSvg';
import { Adopt } from './pages/Adopt';
import { Arena } from './pages/Arena';
import { Extension } from './pages/Extension';
import { Graveyard } from './pages/Graveyard';
import { Landing } from './pages/Landing';
import { PetProfile } from './pages/PetProfile';
import { Zoo } from './pages/Zoo';
import { PettoWalletProvider } from './wallet/WalletProvider';

function NotFound() {
  return (
    <div className="container page" style={{ alignItems: 'center', textAlign: 'center' }}>
      <PetSvg species="blobby" mood="hungry" size={140} />
      <h1 style={{ fontSize: 48 }}>THIS PAGE WANDERED OFF</h1>
      <LinkButton to="/" variant="primary">
        GO HOME
      </LinkButton>
    </div>
  );
}

export function App() {
  return (
    <PettoWalletProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="zoo" element={<Zoo />} />
            <Route path="pet/:address" element={<PetProfile />} />
            <Route path="adopt" element={<Adopt />} />
            <Route path="arena" element={<Arena />} />
            <Route path="graveyard" element={<Graveyard />} />
            <Route path="extension" element={<Extension />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </PettoWalletProvider>
  );
}
