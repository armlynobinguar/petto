import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { runAction, type ActionResult } from '../actions/client';
import { actionUrl, thanksLine } from '../actions/describe';
import { eventLine, timeAgo } from '../actions/feed';
import { blinkUrl } from '../actions/links';
import { fmtSol, parseTipSol, TIP_PRESETS } from '../actions/tips';
import { announceFans, type FanWallState } from '../actions/useFanWall';
import { devnetConnection, explorerTx, FAUCET_URL, metadataOrigin } from '../nft/devnet';
import { MintError, type MintErrorKind } from '../nft/errors';
import type { Pet } from '../pet/engine';
import { Button, Card, Chip, Sticker } from './ui';

type Status =
  | { step: 'idle' }
  | { step: 'sending'; label: string }
  | { step: 'done'; result: ActionResult; line: string }
  | { step: 'failed'; kind: MintErrorKind; message: string };

const FAILURES: Record<MintErrorKind, string> = {
  'no-wallet': 'Connect a Solana wallet that can sign, like Phantom, Solflare or Backpack.',
  rejected: 'You declined in your wallet, so nothing was sent.',
  'insufficient-sol': 'Not enough devnet SOL. It’s free test money: grab some from the faucet, then try again.',
  network: 'Devnet is busy or unreachable. Give it a moment and try again.',
  unknown: 'That didn’t go through.',
};

const ExtLink = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>
    {children}
  </a>
);

/**
 * The pet's fans: cheers, tips and collects from its Blink or from here, read
 * back from devnet. The buttons call the same Action a Blink in a post does.
 */
export function FanWall({ pet, sample, fans }: { pet: Pet; sample: boolean; fans: FanWallState }) {
  const mint = pet.token.address;
  const ghost = pet.mood === 'ghost';
  const wallet = useWallet();
  const { setVisible } = useWalletModal();
  const { wall, loading, error } = fans;
  const [status, setStatus] = useState<Status>({ step: 'idle' });

  // The app's own origin serves the Action; local dev talks to its own dev server.
  const href = (query: Record<string, string>) => actionUrl(window.location.origin, mint, query);

  async function act(label: string, query: Record<string, string>) {
    setStatus({ step: 'sending', label });
    try {
      const result = await runAction(href(query), wallet, devnetConnection());
      const kind = query.do === 'tip' ? 'tip' : 'cheer';
      setStatus({ step: 'done', result, line: thanksLine(pet, kind, kind === 'tip' ? parseTipSol(query.amount) : 0) });
      announceFans();
    } catch (e) {
      const err = e instanceof MintError ? e : new MintError('unknown', String(e));
      setStatus({ step: 'failed', kind: err.kind, message: err.kind === 'unknown' ? err.message : FAILURES[err.kind] });
    }
  }

  const busy = status.step === 'sending';
  const buttons: { label: string; query: Record<string, string> }[] = ghost
    ? [{ label: 'LEAVE A FLOWER', query: { do: 'cheer' } }]
    : [{ label: 'CHEER (FREE)', query: { do: 'cheer' } }, ...TIP_PRESETS.map((sol) => ({ label: `TIP ${sol} SOL`, query: { do: 'tip', amount: sol } }))];

  return (
    <Card className="stack" style={{ gap: 12 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <span className="display" style={{ fontSize: 18 }}>
          FAN WALL
        </span>
        <Sticker tilt={-3} bg="var(--sky)" color="var(--ink)">
          BLINK
        </Sticker>
      </div>

      {sample ? (
        <span className="muted">Sample pets have no fans yet. Load a live token to cheer it.</span>
      ) : (
        <>
          {wall && (
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }} aria-label="Fan totals">
              <Chip bg="var(--yellow)">
                {wall.cheers} {ghost ? (wall.cheers === 1 ? 'FLOWER' : 'FLOWERS') : wall.cheers === 1 ? 'CHEER' : 'CHEERS'}
              </Chip>
              <Chip bg="var(--mint)">{fmtSol(wall.tippedLamports)} TIPPED</Chip>
              <Chip bg="var(--lilac)">
                {wall.fans} {wall.fans === 1 ? 'FAN' : 'FANS'}
              </Chip>
              {wall.today > 0 && <Chip bg="var(--pink)">{wall.today} TODAY</Chip>}
            </div>
          )}

          {!wallet.publicKey ? (
            <Button variant="dark" onClick={() => setVisible(true)} disabled={wallet.connecting}>
              {wallet.connecting ? 'CONNECTING…' : `CONNECT WALLET TO ${ghost ? 'LEAVE A FLOWER' : 'CHEER OR TIP'}`}
            </Button>
          ) : (
            <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
              {buttons.map((b, i) => (
                <Button key={b.label} size="sm" variant={i === 0 ? 'primary' : 'light'} onClick={() => act(b.label, b.query)} disabled={busy}>
                  {busy && status.label === b.label ? 'CHECK YOUR WALLET…' : b.label}
                </Button>
              ))}
            </div>
          )}

          {status.step === 'done' && (
            <div className="stack" style={{ gap: 6, border: 'var(--border)', padding: 10, background: 'var(--mint)' }} role="status">
              <b>“{status.line}”</b>
              <ExtLink href={explorerTx(status.result.signature)}>View transaction ↗</ExtLink>
            </div>
          )}
          {status.step === 'failed' && (
            <div className="stack" style={{ gap: 6, border: 'var(--border)', padding: 10, background: 'var(--alarm)' }} role="alert">
              <span>{status.message}</span>
              {status.kind === 'insufficient-sol' && wallet.publicKey && (
                <span>
                  <ExtLink href={FAUCET_URL}>Open the devnet faucet ↗</ExtLink> and paste your address:{' '}
                  <code style={{ wordBreak: 'break-all', userSelect: 'all' }}>{wallet.publicKey.toBase58()}</code>
                </span>
              )}
            </div>
          )}

          {loading && !wall ? (
            <div className="skeleton" style={{ height: 60 }} role="status" aria-label="Loading fans" />
          ) : error && !wall ? (
            <span className="muted">Couldn’t reach devnet for the fan wall. It will be back shortly.</span>
          ) : wall && wall.latest.length ? (
            <ul className="stack" style={{ gap: 6, listStyle: 'none', margin: 0, padding: 0 }}>
              {wall.latest.map((e) => (
                <li key={e.signature} className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                  <a href={explorerTx(e.signature)} target="_blank" rel="noreferrer">
                    {eventLine(e, ghost)}
                  </a>
                  <span className="muted">{timeAgo(e.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            wall && <span className="muted">No fans yet. Be the first, or post {pet.name}’s Blink so others can cheer from X.</span>
          )}

          <span className="muted">
            Solana Actions on devnet: every cheer and tip is a real transaction. <ExtLink href={blinkUrl(metadataOrigin(), mint)}>Open the Blink ↗</ExtLink>
          </span>
        </>
      )}
    </Card>
  );
}
