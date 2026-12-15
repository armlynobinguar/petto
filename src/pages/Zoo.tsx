import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CollectedPets } from '../components/CollectedPets';
import { Habitat } from '../components/Habitat';
import './zoo.css';
import { PetCard } from '../components/PetCard';
import { TrainerCard } from '../components/TrainerCard';
import { DemoBanner, EmptyZoo, ErrorBox, LoadingPets } from '../components/States';
import { Card, Chip, LinkButton, MoodBadge, Sticker } from '../components/ui';
import { MOCK_QUESTS } from '../data/mock';
import { useSolChange, useZoo } from '../lib/data';
import { fmtPct, petSays, weatherFor, type Pet } from '../pet/engine';
import { MOOD_ORDER, moodCountLabel, moodCounts } from '../pet/tone';
import { useWalletMints } from '../wallet/useWalletMints';
import { usePageTitle } from '../lib/title';
import { CoinGeckoCredit } from '../components/CoinGeckoCredit';

/** Show whoever needs attention first. */
function featured(pets: Pet[]): Pet {
  const order = ['critical', 'sick', 'hungry', 'thriving', 'happy', 'ghost'];
  return [...pets].sort((a, b) => order.indexOf(a.mood) - order.indexOf(b.mood))[0];
}

export function Zoo() {
  usePageTitle('My zoo');
  const wallet = useWalletMints();
  const zoo = useZoo(wallet.mints);
  const sol = useSolChange();
  const weather = weatherFor(sol.data ?? 0);
  const [cleaned, setCleaned] = useState(0);

  const pets = zoo.data ?? [];
  const pet = pets.length ? featured(pets) : null;
  const needCare = pets.filter((p) => ['sick', 'critical', 'hungry'].includes(p.mood)).length;
  const best = pets.length ? [...pets].sort((a, b) => MOOD_ORDER.indexOf(a.mood) - MOOD_ORDER.indexOf(b.mood))[0] : null;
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
              title="Couldn't read your wallet"
              body="The Solana RPC didn't answer. Public RPCs are often busy, so try again in a moment."
              onRetry={wallet.reload}
            />
          ) : zoo.loading ? (
            <LoadingPets />
          ) : zoo.error ? (
            <ErrorBox
              title="Couldn't read your zoo"
              body="We couldn't load market data for your tokens right now. Check your connection and try again."
              onRetry={zoo.reload}
            />
          ) : !pet ? (
            <EmptyZoo />
          ) : (
            <>
              <div className="zoo-hero">
                <div className="zoo-hero__habitat">
                  <Habitat pet={pet} weather={weather} onClean={() => setCleaned((c) => c + 5)} />
                </div>
                <div className="stack zoo-hero__copy">
                  <div className="row" style={{ gap: 8 }}>
                    <Sticker tilt={-2}>
                      {weather} · SOL {fmtPct(sol.data ?? 0)}
                    </Sticker>
                    <MoodBadge mood={pet.mood} filled />
                    {cleaned > 0 && <Chip bg="var(--sky)">+{cleaned} pts</Chip>}
                  </div>
                  <h1 className="t-h1">{pet.name}</h1>
                  <span className="label" style={{ color: 'var(--ink-2)' }}>
                    ${pet.token.symbol} · {pet.stage} · {pet.ageDays} days
                  </span>
                  <div className="zoo-hero__says">“{petSays(pet)}”</div>
                  <div className="row" style={{ gap: 10 }}>
                    <LinkButton to={`/pet/${pet.token.address}`} variant="primary">
                      Visit {pet.name}
                    </LinkButton>
                    <LinkButton to={`/pet/${pet.token.address}#chat`}>Ask why</LinkButton>
                  </div>
                </div>
              </div>

              <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
                <h2 className="t-h2">My zoo · {pets.length} pets</h2>
                <span className="row" style={{ gap: 6 }} aria-label={needCare ? `${needCare} need care` : 'Everyone is doing fine'}>
                  {moodCounts(pets.map((p) => p.mood)).map((c) => (
                    <MoodBadge key={c.mood} mood={c.mood} filled label={moodCountLabel(c)} />
                  ))}
                </span>
              </div>
              <div className="grid-auto grid-auto--pair" style={{ ['--min' as string]: '170px', ['--gap' as string]: '14px' }}>
                {pets.map((p) => (
                  <PetCard key={p.id} pet={p} />
                ))}
              </div>
            </>
          )}
          {wallet.connected && <CollectedPets />}
        </div>

        <aside className="split__side">
          <TrainerCard pets={pets} top={best} />
          <Card flat className="stack" style={{ gap: 10 }}>
            <h2 className="t-h3">Daily quests</h2>
            {MOCK_QUESTS.map((q) => (
              <label key={q.name} className="row" style={{ gap: 10, justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}>
                  <input type="checkbox" defaultChecked={q.done} style={{ width: 18, height: 18, accentColor: '#111' }} />
                  {q.name}
                </span>
                <span className="num">{q.reward}</span>
              </label>
            ))}
          </Card>
          {raid && (
            <Card flat style={{ background: 'var(--alarm)' }} className="stack">
              <h2 className="t-h3">Raid: ${raid.token.symbol}</h2>
              <p style={{ margin: '6px 0 12px' }}>
                {raid.name} is {raid.mood}. Rally holders to give it a shield.
              </p>
              <Link to={`/pet/${raid.token.address}`} className="btn btn--dark">
                Join raid
              </Link>
            </Card>
          )}
          <span className="muted" style={{ fontWeight: 700 }}>
            <CoinGeckoCredit />
          </span>
        </aside>
      </div>
    </div>
  );
}
