import type { FanWall } from '../actions/feed';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { chat, EMPTY_MEMORY, SOURCE_LABEL, SUGGESTIONS, type Memory, type Source } from '../pet/chat';
import type { Pet } from '../pet/engine';
import type { PetHistory } from '../pet/history';
import type { PetEntry } from '../season/board';
import { Button } from './ui';
import './chat.css';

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

  return (
    <section id="chat" className="card card--shadow stack" style={{ gap: 12 }} aria-label={`Talk to ${pet.name}`}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 24 }}>TALK TO {pet.name.toUpperCase()}</h2>
        <span className="chip" style={{ background: 'var(--ink)', color: 'var(--yellow)' }}>
          {remembers ? `REMEMBERS ${history.days.length} DAYS` : 'ANSWERS FROM LIVE DATA'}
        </span>
      </div>
      <div ref={log} className="stack chat-log" style={{ gap: 10, maxHeight: 360, overflowY: 'auto' }} aria-live="polite">
        {state.msgs.map((m, i) => (
          <div key={i} className="stack" style={{ gap: 4, alignSelf: m.from === 'you' ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
            <div
              style={{
                padding: '10px 12px',
                lineHeight: 1.45,
                background: m.from === 'you' ? 'var(--ink)' : 'var(--paper)',
                color: m.from === 'you' ? 'var(--paper)' : 'var(--ink)',
                border: 'var(--border)',
              }}
            >
              {m.text}
            </div>
            {m.sources && m.sources.length > 0 && (
              <span className="muted" style={{ fontSize: 12 }}>
                Based on: {m.sources.map((s) => SOURCE_LABEL[s]).join(' · ')}
              </span>
            )}
          </div>
        ))}
        {thinking && (
          <div className="muted" role="status" style={{ alignSelf: 'flex-start', fontWeight: 700 }}>
            {pet.name} is thinking…
          </div>
        )}
      </div>
      <div className="row chat-suggestions" style={{ gap: 8 }}>
        {state.suggestions.map((s) => (
          <Button key={s} size="sm" onClick={() => ask(s)} disabled={thinking} style={{ fontFamily: 'var(--font-body)', fontWeight: 700 }}>
            {s}
          </Button>
        ))}
      </div>
      <form onSubmit={submit} className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
        <label htmlFor="chat-input" className="sr-only">
          Message {pet.name}
        </label>
        <input
          id="chat-input"
          className="input"
          placeholder={`Ask ${pet.name} anything… e.g. "how was Dec 3?"`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoComplete="off"
          enterKeyHint="send"
        />
        <Button type="submit" variant="primary" disabled={thinking}>
          SEND
        </Button>
      </form>
      <span className="muted">Not financial advice. Data by CoinGecko API.</span>
    </section>
  );
}
