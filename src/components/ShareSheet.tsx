import { useEffect, useRef, useState } from 'react';
import { renderPetCard } from '../nft/card';
import { metadataOrigin } from '../nft/devnet';
import type { Pet } from '../pet/engine';
import { MOOD_STAGE } from '../pet/species';
import { svgDataUri } from '../share/art';
import { shareUrls } from '../share/links';
import { petTitle } from '../share/text';
import { Button } from './ui';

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

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-label={`Share ${petTitle(pet)}`}
      style={{ border: 'var(--border)', boxShadow: 'var(--shadow-lg)', padding: 0, width: 'min(620px, 94vw)', background: 'var(--yellow)' }}
    >
      <div className="stack" style={{ gap: 14, padding: 22 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 26 }}>SHARE {pet.name.toUpperCase()}</h2>
          <Button size="sm" onClick={() => dialog.current?.close()} aria-label="Close">
            ✕
          </Button>
        </div>

        <figure
          style={{
            margin: 0,
            border: 'var(--border)',
            background: MOOD_STAGE[pet.mood],
            position: 'relative',
            aspectRatio: preview === 'fallback' ? '1' : '1200 / 630',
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

        <code style={{ wordBreak: 'break-all', fontSize: 13, background: 'var(--paper)', border: 'var(--border)', padding: '8px 10px' }}>{links.page}</code>
      </div>
    </dialog>
  );
}
