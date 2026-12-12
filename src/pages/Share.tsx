import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { PetSvg } from '../components/PetSvg';
import { Button, Card, LinkButton } from '../components/ui';
import { mintFromShare } from '../onboard/shared';
import { usePageTitle } from '../lib/title';

/**
 * Where the phone's share sheet lands (manifest share_target): share a
 * pump.fun page, a Solscan link or a post with a contract address to Petto
 * and its pet opens. If nothing in the share looks like a token, ask for one.
 */
export function Share() {
  usePageTitle('Shared to Petto');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const shared = { title: params.get('title'), text: params.get('text'), url: params.get('url') };
  const mint = mintFromShare(shared);
  const [draft, setDraft] = useState('');
  const [miss, setMiss] = useState(false);

  if (mint) return <Navigate to={`/pet/${mint}`} replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const m = mintFromShare({ text: draft, url: draft });
    if (m) navigate(`/pet/${m}`);
    else setMiss(true);
  };

  const what = [shared.title, shared.text, shared.url].filter(Boolean).join(' ').trim();

  return (
    <div className="container page" style={{ maxWidth: 560 }}>
      <Card shadow="lg" className="stack" style={{ gap: 14, alignItems: 'flex-start' }}>
        <span className="stage" style={{ width: 120, height: 120, background: 'var(--gold)', transform: 'rotate(-3deg)' }}>
          <PetSvg species="blobby" mood="hungry" size={96} />
        </span>
        <h1 className="t-h2">No token in that one</h1>
        <p style={{ lineHeight: 1.5 }}>
          Petto couldn't find a Solana token in what you shared. Share a token page (pump.fun, Solscan, Birdeye), a Petto pet link, or paste the token's address
          below.
        </p>
        {what && (
          <span className="muted" style={{ wordBreak: 'break-all' }}>
            You shared: “{what.length > 140 ? `${what.slice(0, 140)}…` : what}”
          </span>
        )}
        <form onSubmit={submit} className="stack" style={{ gap: 10, width: '100%' }}>
          <div className="field">
            <label htmlFor="share-mint">Token address</label>
            <input
              id="share-mint"
              className="input"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setMiss(false);
              }}
              placeholder="e.g. DezXAZ8z7Pnrn…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="go"
              aria-invalid={miss}
              aria-describedby={miss ? 'share-miss' : undefined}
            />
            {miss && (
              <span id="share-miss" role="alert" style={{ fontWeight: 700 }}>
                That doesn't look like a Solana token address.
              </span>
            )}
          </div>
          <Button type="submit" variant="primary" block>
            Hatch it
          </Button>
        </form>
        <LinkButton to="/adopt" variant="ghost">
          Or adopt a trending one
        </LinkButton>
      </Card>
    </div>
  );
}
