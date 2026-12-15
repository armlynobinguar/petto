import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { devnetConnection, explorerAddress, explorerTx, FAUCET_URL, metadataOrigin } from '../nft/devnet';
import { lamportsToSol, MintError, type MintErrorKind } from '../nft/errors';
import { ticker } from '../nft/metadata';
import { mintPet, type MintResult } from '../nft/mint';
import { announceCollected, useCollectedPets } from '../nft/useCollected';
import type { Pet } from '../pet/engine';
import { Button, Card, Chip, LinkButton, Sticker } from './ui';
import { CoinGeckoCredit } from './CoinGeckoCredit';

type Status = { step: 'idle' } | { step: 'minting' } | { step: 'done'; result: MintResult } | { step: 'failed'; kind: MintErrorKind; need?: number };

const FAILURES: Record<MintErrorKind, { title: string; body: string }> = {
  'no-wallet': { title: 'Connect a wallet', body: 'Collecting needs a Solana wallet that can sign, like Phantom, Solflare or Backpack.' },
  rejected: { title: 'Signature cancelled', body: 'You declined in your wallet, so nothing was minted and no SOL was spent.' },
  'insufficient-sol': { title: 'Not enough devnet SOL', body: 'Devnet SOL is free test money. Grab some from the faucet, then try again.' },
  network: { title: 'Devnet didn’t answer', body: 'The devnet RPC is busy or unreachable. Give it a moment and try again.' },
  unknown: { title: 'Mint failed', body: 'Something went wrong while minting. Nothing was charged if the transaction didn’t land.' },
};

const ExtLink = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>
    {children}
  </a>
);

/**
 * "Collect this pet": mints the pet as a Metaplex Core NFT on Solana devnet,
 * signed by the connected wallet. The NFT's metadata is live, so its art and
 * stats keep following the token.
 */
export function CollectPet({ pet, sample }: { pet: Pet; sample: boolean }) {
  const wallet = useWallet();
  const { setVisible } = useWalletModal();
  const collected = useCollectedPets();
  const [status, setStatus] = useState<Status>({ step: 'idle' });
  const owned = collected.pets?.filter((c) => c.mint === pet.token.address) ?? [];

  async function collect() {
    setStatus({ step: 'minting' });
    try {
      const result = await mintPet(devnetConnection(), wallet, pet, metadataOrigin());
      setStatus({ step: 'done', result });
      announceCollected();
    } catch (e) {
      const err = e instanceof MintError ? e : new MintError('unknown', String(e));
      setStatus({ step: 'failed', kind: err.kind, need: err.needLamports });
    }
  }

  const fail = status.step === 'failed' ? FAILURES[status.kind] : null;

  return (
    <Card flat className="stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 className="t-h3">Collect this pet</h2>
        <Sticker tilt={3} bg="var(--lilac)" color="var(--ink)">
          Devnet
        </Sticker>
      </div>
      <p style={{ margin: 0, lineHeight: 1.45 }}>
        Mint {pet.name} as a Solana NFT. Its art and stats stay live, changing as {ticker(pet.token.symbol)} changes. Runs on devnet, the free test network: no
        real SOL needed.
      </p>

      {owned.length > 0 && status.step !== 'done' && (
        <div className="row" style={{ gap: 8 }}>
          <Chip bg="var(--mint)">You own {owned.length > 1 ? `${owned.length} of these` : 'this pet'}</Chip>
          <ExtLink href={explorerAddress(owned[0].asset)}>View on explorer ↗</ExtLink>
        </div>
      )}

      {sample ? (
        <span className="muted">Sample pets can’t be collected. Load a live token to mint it.</span>
      ) : !wallet.publicKey ? (
        <Button variant="dark" onClick={() => setVisible(true)} disabled={wallet.connecting}>
          {wallet.connecting ? 'Connecting…' : 'Connect wallet to collect'}
        </Button>
      ) : status.step === 'done' ? (
        <div className="stack" style={{ gap: 8 }} role="status">
          <Chip bg="var(--mint)">Collected on devnet</Chip>
          <span>{pet.name} is in your wallet. Wallets may take a minute to show devnet NFTs (switch your wallet to devnet to see it there).</span>
          <div className="row" style={{ gap: 14 }}>
            <ExtLink href={explorerAddress(status.result.asset)}>View NFT ↗</ExtLink>
            <ExtLink href={explorerTx(status.result.signature)}>View transaction ↗</ExtLink>
          </div>
          <LinkButton to="/zoo">See it in your zoo</LinkButton>
        </div>
      ) : (
        <>
          {fail && (
            <div className="stack notice" style={{ background: 'var(--alarm)' }} role="alert">
              <b>{fail.title}</b>
              <span>{fail.body}</span>
              {status.step === 'failed' && status.kind === 'insufficient-sol' && (
                <span>
                  {status.need ? `You need about ${lamportsToSol(status.need).toFixed(4)} devnet SOL. ` : ''}
                  <ExtLink href={FAUCET_URL}>Open the devnet faucet ↗</ExtLink> and paste your address:{' '}
                  <code style={{ wordBreak: 'break-all', userSelect: 'all' }}>{wallet.publicKey.toBase58()}</code>
                </span>
              )}
            </div>
          )}
          <Button variant="primary" onClick={collect} disabled={status.step === 'minting'}>
            {status.step === 'minting' ? 'Check your wallet…' : fail ? 'Try again' : 'Collect on devnet'}
          </Button>
        </>
      )}
      <span className="muted">
        Metaplex Core NFT · costs ~0.0023 devnet SOL in rent · <CoinGeckoCredit />
      </span>
    </Card>
  );
}
