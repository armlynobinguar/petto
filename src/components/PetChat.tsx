import type { FanWall } from '../actions/feed';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { chat, EMPTY_MEMORY, SUGGESTIONS, type Memory, type Source } from '../pet/chat';
import type { Pet } from '../pet/engine';
import { dayLabel, type PetHistory } from '../pet/history';
import type { PetEntry } from '../season/board';
import { receipts } from '../pet/vitals';
import { MOOD_TONE } from '../pet/tone';
import { PetSvg } from './PetSvg';
import { Button } from './ui';
import './chat.css';
import { CoinGeckoCredit } from './CoinGeckoCredit';

interface Msg {
  from: 'you' | 'pet';
  text: string;
  sources?: Source[];
}

interface Saved {
  msgs: Msg[];
  memory: Memory;
  suggestions: string[];
}

/** How long the pet "thinks" before a reply appears, so answers don't snap in. */
const THINK_MS = 350;
const KEY = (mint: string) => `petto.chat:${mint}`;

/** The conversation survives a reload in the same tab, but not a new visit. */
function load(mint: string): Saved | null {
  try {
    const raw = sessionStorage.getItem(KEY(mint));
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

function save(mint: string, s: Saved) {
  try {
    sessionStorage.setItem(KEY(mint), JSON.stringify({ ...s, msgs: s.msgs.slice(-40) }));
  } catch {
    // Storage full or blocked: the chat still works, it just won't survive a reload.
  }
}

export function PetChat({
  pet,
  history,
  solChange24h,
  fans,
  seasonEntry,
}: {
  pet: Pet;
  history?: PetHistory | null;
  solChange24h?: number | null;
  fans?: FanWall | null;
  seasonEntry?: PetEntry | null;
}) {
  const mint = pet.token.address;
  const [state, setState] = useState<Saved>(
    () =>
      load(mint) ?? {
        msgs: [{ from: 'pet', text: `Hi, I'm ${pet.name}! Ask me how I'm feeling, how my week went, or anything about my numbers.`, sources: [] }],
        memory: EMPTY_MEMORY,
        suggestions: SUGGESTIONS,
      },
  );
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => save(mint, state), [mint, state]);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' });
  }, [state.msgs.length, thinking]);

  const ask = (text: string) => {
    const q = text.trim();
    if (!q || thinking) return;
    setDraft('');
    setState((s) => ({ ...s, msgs: [...s.msgs, { from: 'you', text: q }] }));
    setThinking(true);
    window.setTimeout(() => {
      setState((s) => {
        const r = chat(pet, q, { history, solChange24h, fans, seasonEntry, memory: s.memory });
        return { msgs: [...s.msgs, { from: 'pet', text: r.text, sources: r.sources }], memory: r.memory, suggestions: r.suggestions };
      });
      setThinking(false);
    }, THINK_MS);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  const remembers = history && history.days.length > 0 && !history.sample;
  // The example asks about a real day in the pet's memory (a week back), so it always has an answer.
  const exampleDay = history?.days.length ? history.days[Math.max(0, history.days.length - 8)] : null;
  const placeholder = exampleDay ? `Ask ${pet.name}, e.g. "how was ${dayLabel(exampleDay.t)}?"` : `Ask ${pet.name} how it's feeling`;

  return (
    <section id="chat" className="card card--flat stack chat" style={{ gap: 12 }} aria-label={`Talk to ${pet.name}`}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
        <h2 className="t-h3">Talk to {pet.name}</h2>
        <span className="chip" style={{ background: 'var(--ink)', color: 'var(--yellow)', borderColor: 'var(--ink)' }}>
          {remembers ? `Remembers ${history.days.length} days` : 'Answers from live data'}
        </span>
      </div>
      <div ref={log} className="chat-log" aria-live="polite">
        {state.msgs.map((m, i) =>
          m.from === 'you' ? (
            <div key={i} className="bubble bubble--you">
              {m.text}
            </div>
          ) : (
            <div key={i} className="chat-pet">
              <span className="chat-pet__face" style={{ background: MOOD_TONE[pet.mood] }} aria-hidden="true">
                <PetSvg species={pet.species} mood={pet.mood} size={40} />
              </span>
              <div className="bubble bubble--pet">
                {m.text}
                {m.sources && m.sources.length > 0 && (
                  <ul className="receipts" aria-label="Where this answer came from">
                    {receipts(m.sources, pet, solChange24h).map((r) => (
                      <li key={r.text} title={r.title}>
                        {r.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ),
        )}
        {thinking && (
          <div className="muted" role="status" style={{ fontWeight: 700 }}>
            {pet.name} is thinking…
          </div>
        )}
      </div>
      <div className="row chat-suggestions" style={{ gap: 6 }}>
        {state.suggestions.map((s) => (
          <Button key={s} size="sm" onClick={() => ask(s)} disabled={thinking} style={{ fontFamily: 'var(--font-body)', fontWeight: 700 }}>
            {s}
          </Button>
        ))}
      </div>
      <form onSubmit={submit} className="chat-field">
        <label htmlFor="chat-input" className="sr-only">
          Message {pet.name}
        </label>
        <input id="chat-input" placeholder={placeholder} value={draft} onChange={(e) => setDraft(e.target.value)} autoComplete="off" enterKeyHint="send" />
        <Button type="submit" variant="primary" size="sm" disabled={thinking}>
          Send
        </Button>
      </form>
      <span className="muted">
        Not financial advice. <CoinGeckoCredit />.
      </span>
    </section>
  );
}
