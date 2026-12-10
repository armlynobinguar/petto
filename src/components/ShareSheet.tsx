import { useEffect, useRef, useState } from 'react';
import { blinkUrl } from '../actions/links';
import { renderPetCard } from '../nft/card';
import { metadataOrigin } from '../nft/devnet';
import type { Pet } from '../pet/engine';
import { MOOD_STAGE } from '../pet/species';
import { svgDataUri } from '../share/art';
import { shareUrls, xIntentUrl } from '../share/links';
import { petTitle, shareText } from '../share/text';
import { X_URL_LENGTH, xRemaining } from '../share/xlength';
import { Button, LinkButton } from './ui';

/**
 * "Share your pet": a preview of the 1200×630 card that shows under the
 * link, plus ways to post it.
 *
 * Links always point at a public site (production when running locally,
 * since nobody else can open localhost); the preview is drawn by whichever
 * site is running, so it works in dev too. Sample pets have no live card,
 * so they preview the square NFT card drawn in the browser.
 */
export function ShareSheet({ pet, sample, onClose }: { pet: Pet; sample: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const mint = pet.token.address;
  const links = shareUrls(metadataOrigin(), mint);
  const fallback = svgDataUri(renderPetCard(pet));
  const [preview, setPreview] = useState<'loading' | 'live' | 'fallback'>(sample ? 'fallback' : 'loading');
  const live = shareUrls(window.location.origin, mint).image;
  const [text, setText] = useState(() => shareText(pet));
  // X adds the link after a space; it counts 23 whatever its length.
  const left = xRemaining(text) - X_URL_LENGTH - 1;

  const linkBox = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState<'idle' | 'copied' | 'select'>('idle');

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const [saving, setSaving] = useState(false);
  const fileBase = `petto-${pet.token.symbol}-${pet.name}`
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+$/, '');

  /** Saves the PNG card, or the square SVG card when the PNG can't be drawn (sample pets, outages). */
  async function download() {
    setSaving(true);
    let href = fallback;
    let name = `${fileBase}.svg`;
    let revoke: string | undefined;
    if (preview !== 'fallback') {
      try {
        const res = await fetch(live);
        if (res.ok && res.headers.get('content-type')?.startsWith('image/png')) {
          href = revoke = URL.createObjectURL(await res.blob());
          name = `${fileBase}.png`;
        }
      } catch {
        // Keep the SVG card.
      }
    }
    const a = document.createElement('a');
    a.href = href;
    a.download = name;
    a.click();
    if (revoke) setTimeout(() => URL.revokeObjectURL(revoke), 10_000);
    setSaving(false);
  }

  // Phones (and some desktops) have a system share sheet: Messages, Telegram, Instagram and the rest.
  const canNativeShare = typeof navigator.share === 'function';

  async function nativeShare() {
    try {
      await navigator.share({ title: petTitle(pet), text: text.trim(), url: links.page });
    } catch {
      // Cancelled, or the system refused: the other buttons are still there.
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(links.page);
      setCopied('copied');
    } catch {
      // No clipboard access (old browser, insecure context): select the link so it can be copied by hand.
      const range = document.createRange();
      if (linkBox.current) range.selectNodeContents(linkBox.current);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      setCopied('select');
    }
    setTimeout(() => setCopied('idle'), 2500);
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-label={`Share ${petTitle(pet)}`} className="sheet">
      <div className="stack" style={{ gap: 14, padding: '26px 22px 22px' }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 className="t-h2">Share {pet.name}</h2>
          <Button size="sm" onClick={() => dialog.current?.close()} aria-label="Close">
            ✕
          </Button>
        </div>

        <figure
          style={{
            margin: 0,
            border: 'var(--border)',
            borderRadius: 'var(--r-2)',
            overflow: 'hidden',
            background: MOOD_STAGE[pet.mood],
            position: 'relative',
            aspectRatio: preview === 'fallback' ? '1' : '1200 / 630',
            // The square fallback would fill the screen at full width.
            width: preview === 'fallback' ? 'min(100%, 300px)' : '100%',
            alignSelf: 'center',
          }}
        >
          {preview === 'loading' && <div className="skeleton" style={{ position: 'absolute', inset: 0 }} role="status" aria-label="Drawing the share card" />}
          <img
            src={preview === 'fallback' ? fallback : live}
            alt={`${petTitle(pet)}'s share card`}
            onLoad={() => setPreview((p) => (p === 'loading' ? 'live' : p))}
            onError={() => setPreview('fallback')}
            style={{ display: 'block', width: '100%', height: '100%', opacity: preview === 'loading' ? 0 : 1 }}
          />
        </figure>
        {preview === 'fallback' && (
          <span className="muted" style={{ fontWeight: 700 }}>
            {sample ? 'Sample pet: the live card needs a real token.' : 'The live card is taking a nap. Your post still links to the pet.'}
          </span>
        )}

        <div className="field">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <label htmlFor="share-text">Your post</label>
            <span
              className="muted"
              aria-live="polite"
              style={{ fontWeight: 700, background: left < 0 ? 'var(--alarm)' : undefined, padding: '0 6px' }}
              title="X counts every link as 23 characters and emoji as 2"
            >
              {left < 0 ? `${-left} over` : `${left} left`}
            </span>
          </div>
          <textarea
            id="share-text"
            className="input"
            rows={7}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={left < 0}
            style={{ resize: 'vertical', minHeight: 150, padding: 10, lineHeight: 1.4 }}
          />
        </div>

        {/* Opens X's composer, filled in. Nothing is posted until the person presses Post there. */}
        <LinkButton to={xIntentUrl(text.trim(), links.page)} variant="dark" size="lg" block external>
          Post on X
        </LinkButton>

        {!sample && (
          <div
            className="row"
            style={{
              gap: 10,
              flexWrap: 'nowrap',
              alignItems: 'center',
              border: 'var(--border-2)',
              borderRadius: 12,
              background: 'var(--sky)',
              padding: '8px 10px',
            }}
          >
            <span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}>
              <b>This link is a Blink.</b> Blink-aware wallets show cheer, tip and collect buttons right in the post (devnet).
            </span>
            <LinkButton to={blinkUrl(metadataOrigin(), mint)} size="sm" external>
              Try it
            </LinkButton>
          </div>
        )}

        <div className="row" style={{ gap: 8, flexWrap: 'nowrap', alignItems: 'stretch' }}>
          <code
            ref={linkBox}
            style={{
              flex: 1,
              minWidth: 0,
              wordBreak: 'break-all',
              fontSize: 13,
              background: 'var(--sun)',
              border: '2px dashed var(--ink)',
              borderRadius: 10,
              padding: '8px 10px',
            }}
          >
            {links.page}
          </code>
          <Button size="sm" onClick={copyLink} aria-live="polite">
            {copied === 'copied' ? 'Copied!' : copied === 'select' ? 'Press Ctrl+C' : 'Copy link'}
          </Button>
        </div>

        <div className="row" style={{ gap: 8 }}>
          {canNativeShare && (
            <Button variant="mint" size="sm" onClick={nativeShare} style={{ flex: 1 }}>
              More apps…
            </Button>
          )}
          <Button size="sm" onClick={download} disabled={saving} style={{ flex: 1 }}>
            {saving ? 'Saving…' : 'Download card'}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
