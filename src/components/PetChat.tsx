import { useState, type FormEvent } from 'react';
import { reply, SUGGESTIONS } from '../pet/chat';
import type { Pet } from '../pet/engine';
import { Button } from './ui';

interface Msg {
  from: 'you' | 'pet';
  text: string;
}

export function PetChat({ pet }: { pet: Pet }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'pet', text: `Hi, I'm ${pet.name}! Ask me anything about how I'm doing.` }]);
  const [draft, setDraft] = useState('');

  const ask = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setMsgs((m) => [...m, { from: 'you', text: q }, { from: 'pet', text: reply(pet, q) }]);
    setDraft('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(draft);
  };

  return (
    <section id="chat" className="card card--shadow stack" style={{ gap: 12 }} aria-label={`Talk to ${pet.name}`}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 24 }}>TALK TO {pet.name.toUpperCase()}</h2>
        <span className="chip" style={{ background: 'var(--ink)', color: 'var(--yellow)' }}>
          ANSWERS FROM LIVE DATA
        </span>
      </div>
      <div className="stack" style={{ gap: 10, maxHeight: 320, overflowY: 'auto' }} aria-live="polite">
        {msgs.map((m, i) => (
          <div
            key={i}
            style={{
              alignSelf: m.from === 'you' ? 'flex-end' : 'flex-start',
              maxWidth: '82%',
              padding: '10px 12px',
              lineHeight: 1.45,
              background: m.from === 'you' ? 'var(--ink)' : 'var(--paper)',
              color: m.from === 'you' ? 'var(--paper)' : 'var(--ink)',
              border: 'var(--border)',
            }}
          >
            {m.text}
          </div>
        ))}
      </div>
      <div className="row" style={{ gap: 8 }}>
        {SUGGESTIONS.map((s) => (
          <Button key={s} size="sm" onClick={() => ask(s)} style={{ fontFamily: 'var(--font-body)', fontWeight: 700 }}>
            {s}
          </Button>
        ))}
      </div>
      <form onSubmit={submit} className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
        <label htmlFor="chat-input" className="sr-only">
          Message {pet.name}
        </label>
        <input id="chat-input" className="input" placeholder={`Ask ${pet.name} anything…`} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <Button type="submit" variant="primary">
          SEND
        </Button>
      </form>
      <span className="muted">Not financial advice. Data by CoinGecko API.</span>
    </section>
  );
}
