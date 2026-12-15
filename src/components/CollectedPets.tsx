import { Link } from 'react-router-dom';
import { usePetsFor } from '../lib/data';
import { explorerAddress } from '../nft/devnet';
import { useCollectedPets } from '../nft/useCollected';
import { PetCard } from './PetCard';
import { Button, Card, Sticker, SectionTitle } from './ui';
import { CoinGeckoCredit } from './CoinGeckoCredit';

/**
 * The connected wallet's Petto NFTs on devnet, each shown with its pet's
 * live state, exactly as the NFT's metadata shows it right now.
 */
export function CollectedPets() {
  const collected = useCollectedPets();
  const live = usePetsFor(collected.pets?.map((c) => c.mint) ?? null);

  if (!collected.pets && !collected.loading && !collected.error) return null;

  const byMint = new Map((live.data ?? []).map((p) => [p.token.address, p]));
  const count = collected.pets?.length ?? 0;

  return (
    <section className="stack" style={{ gap: 12 }} aria-label="Collected pet NFTs on Solana devnet">
      <div className="row" style={{ gap: 10, alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <SectionTitle
            title={`Collected · ${count} NFT${count === 1 ? '' : 's'}`}
            aside={
              <>
                Live state · <CoinGeckoCredit />
              </>
            }
          />
        </div>
        <Sticker tilt={2} bg="var(--lilac)" color="var(--ink)">
          Devnet
        </Sticker>
      </div>

      {collected.loading || (count > 0 && live.loading) ? (
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '190px' }} role="status" aria-label="Loading collected pets">
          {Array.from({ length: Math.max(count, 2) }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 230 }} />
          ))}
        </div>
      ) : collected.error ? (
        <Card className="stack" style={{ gap: 10 }}>
          <span>Couldn’t read your NFTs from devnet. The public RPC is often busy.</span>
          <Button size="sm" onClick={collected.reload}>
            Try again
          </Button>
        </Card>
      ) : count === 0 ? (
        <Card>
          <span>No collected pets yet. Open any pet and press “Collect on devnet” to mint it as a live NFT.</span>
        </Card>
      ) : (
        <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '190px' }}>
          {collected.pets!.map((c) => {
            const pet = byMint.get(c.mint);
            return (
              <div key={c.asset} className="stack" style={{ gap: 6 }}>
                {pet ? (
                  <PetCard pet={pet} />
                ) : (
                  <Card style={{ height: 230 }}>
                    <b>{c.name}</b>
                    <p className="muted">No live market data for this token right now.</p>
                  </Card>
                )}
                <div className="row" style={{ gap: 12 }}>
                  <a href={explorerAddress(c.asset)} target="_blank" rel="noreferrer" style={{ fontWeight: 700, fontSize: 13 }}>
                    NFT on explorer ↗
                  </a>
                  {pet && (
                    <Link to={`/pet/${c.mint}#share`} style={{ fontWeight: 700, fontSize: 13 }} aria-label={`Share ${pet.name} on X`}>
                      Share on X
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
