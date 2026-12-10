import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CollectedPets } from '../components/CollectedPets';
import { Habitat } from '../components/Habitat';
import { PetCard } from '../components/PetCard';
import { DemoBanner, EmptyZoo, ErrorBox, LoadingPets } from '../components/States';
import { Card, Chip, LinkButton, SectionTitle, Sticker } from '../components/ui';
import { MOCK_QUESTS } from '../data/mock';
import { useSolChange, useZoo } from '../lib/data';
import { fmtPct, petSays, weatherFor, type Pet } from '../pet/engine';
import { MOOD_CHIP, MOOD_LABEL } from '../pet/species';
import { useWalletMints } from '../wallet/useWalletMints';

/** Show whoever needs attention first. */
function featured(pets: Pet[]): Pet {
  const order = ['critical', 'sick', 'hungry', 'thriving', 'happy', 'ghost'];
  return [...pets].sort((a, b) => order.indexOf(a.mood) - order.indexOf(b.mood))[0];
}

export function Zoo() {
  const wallet = useWalletMints();
  const zoo = useZoo(wallet.mints);
  const sol = useSolChange();
  const weather = weatherFor(sol.data ?? 0);
  const [cleaned, setCleaned] = useState(0);

  const pets = zoo.data ?? [];
  const pet = pets.length ? featured(pets) : null;
  const needCare = pets.filter((p) => ['sick', 'critical', 'hungry'].includes(p.mood)).length;
  const raid = pets.find((p) => p.mood === 'critical' || p.mood === 'sick');

  return (
    <div className="container page">
      {zoo.demo && <DemoBanner />}
      <div className="split">
        <div className="split__main">
          {wallet.loading ? (
            <LoadingPets label="Reading your wallet…" />
          ) : wallet.error ? (
            <ErrorBox
              title="COULDN'T READ YOUR WALLET"
              body="The Solana RPC didn't answer. Public RPCs are often busy, so try again in a moment."
              onRetry={wallet.reload}
            />
          ) : zoo.loading ? (
            <LoadingPets />
          ) : zoo.error ? (
            <ErrorBox
              title="COULDN'T READ YOUR ZOO"
              body="We couldn't load market data for your tokens right now. Check your connection and try again."
              onRetry={zoo.reload}
            />
          ) : !pet ? (
            <EmptyZoo />
          ) : (
            <>
              <div className="card card--shadow-lg" style={{ padding: 0, display: 'flex', flexWrap: 'wrap', overflow: 'hidden' }}>
                <div style={{ flex: '1 1 320px', borderRight: 'var(--border)' }}>
                  <Habitat pet={pet} weather={weather} onClean={() => setCleaned((c) => c + 5)} />
                </div>
                <div className="stack" style={{ flex: '1 1 320px', padding: 22, gap: 12 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <Sticker tilt={0}>
                      {weather.toUpperCase()} · SOL {fmtPct(sol.data ?? 0)}
                    </Sticker>
                    <Chip bg={MOOD_CHIP[pet.mood]}>{MOOD_LABEL[pet.mood]}</Chip>
                    {cleaned > 0 && <Chip bg="var(--sky)">+{cleaned} PTS</Chip>}
                  </div>
                  <h1 style={{ fontSize: 44 }}>{pet.name.toUpperCase()}</h1>
                  <span className="muted" style={{ fontSize: 15 }}>
                    ${pet.token.symbol} · {pet.stage} · {pet.ageDays} days
                  </span>
                  <div className="card card--dark" style={{ lineHeight: 1.45 }}>
                    “{petSays(pet)}”
                  </div>
                  <div className="row" style={{ gap: 10 }}>
                    <LinkButton to={`/pet/${pet.token.address}`} variant="primary">
                      VISIT {pet.name.toUpperCase()}
                    </LinkButton>
                    <LinkButton to={`/pet/${pet.token.address}#chat`}>ASK WHY</LinkButton>
                  </div>
                </div>
              </div>

              <SectionTitle title={`MY BAG ZOO · ${pets.length} PETS`} aside={needCare ? `${needCare} need care` : 'Everyone is doing fine'} />
              <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '190px' }}>
                {pets.map((p) => (
                  <PetCard key={p.id} pet={p} />
                ))}
              </div>
            </>
          )}
          {wallet.connected && <CollectedPets />}
        </div>

        <aside className="split__side">
          <Card dark style={{ boxShadow: '6px 6px 0 var(--orange)' }}>
            <div className="display" style={{ color: 'var(--yellow)', fontSize: 18 }}>
              SEASON 1 · DECEMBER
            </div>
            <p style={{ margin: '6px 0 10px' }}>Rank #214 · 1,860 pts · ends 31 Dec</p>
            <div style={{ height: 12, border: '2px solid var(--paper)' }}>
              <div style={{ height: '100%', width: '62%', background: 'var(--mint)' }} />
            </div>
          </Card>
          <Card className="stack" style={{ gap: 10 }}>
            <div className="display" style={{ fontSize: 18 }}>
              DAILY QUESTS
            </div>
            {MOCK_QUESTS.map((q) => (
              <label key={q.name} className="row" style={{ gap: 10, justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                  <input type="checkbox" defaultChecked={q.done} style={{ width: 18, height: 18, accentColor: '#111' }} />
                  {q.name}
                </span>
                <span className="display" style={{ fontSize: 13 }}>
                  {q.reward}
                </span>
              </label>
            ))}
          </Card>
          {raid && (
            <Card style={{ background: 'var(--alarm)' }} className="stack">
              <div className="display" style={{ fontSize: 18 }}>
                RAID: ${raid.token.symbol}
              </div>
              <p style={{ margin: '6px 0 12px' }}>
                {raid.name} is {raid.mood}. Rally holders to give it a shield.
              </p>
              <Link to={`/pet/${raid.token.address}`} className="btn btn--dark">
                JOIN RAID
              </Link>
            </Card>
          )}
          <span className="muted" style={{ fontWeight: 700 }}>
            Data by CoinGecko API
          </span>
        </aside>
      </div>
    </div>
  );
}
