import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BROWSERS, INSTALLABLE, detectBrowser, isMobile, type BrowserId, type BrowserInfo } from '../lib/browser';

function Glyph({ b, size = 36 }: { b: BrowserInfo; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flex: 'none',
        background: 'var(--ink)',
        color: 'var(--yellow)',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'var(--font-display)',
        fontSize: size / 2,
      }}
    >
      {b.letter}
    </span>
  );
}

/** Link to the store listing, or the extension page while it isn't published yet. */
function StoreLink({ b, className, style, children }: { b: BrowserInfo; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  if (b.url) {
    return (
      <a href={b.url} target="_blank" rel="noreferrer" className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link to={`/extension#${b.id}`} className={className} style={style}>
      {children}
    </Link>
  );
}

export function useBrowser() {
  const [id, setId] = useState<BrowserId>('chrome');
  useEffect(() => {
    detectBrowser().then(setId);
  }, []);
  return BROWSERS[id];
}

/**
 * "Add to <your browser>" button. `linksOnly` renders the "also on" row instead.
 */
export function InstallExtension({ compact, linksOnly }: { compact?: boolean; linksOnly?: boolean }) {
  const b = useBrowser();
  // Extensions are desktop-only; phones use the web app.
  if (isMobile()) return null;

  if (linksOnly) {
    const others = INSTALLABLE.filter((o) => o.id !== b.id);
    return (
      <p style={{ fontSize: 14, fontWeight: 700 }}>
        Browser extension also on{' '}
        {others.map((o, i) => (
          <span key={o.id}>
            <StoreLink b={o}>{o.name}</StoreLink>
            {i < others.length - 1 ? ' · ' : ''}
          </span>
        ))}
      </p>
    );
  }

  if (!b.supported) {
    return (
      <button type="button" className="btn" disabled>
        {b.name.toUpperCase()} · COMING SOON
      </button>
    );
  }

  return (
    <StoreLink
      b={b}
      className={`btn ${compact ? '' : 'btn--primary btn--lg'}`}
      style={{ paddingLeft: 10 }}
    >
      <Glyph b={b} size={compact ? 32 : 44} />
      ADD TO {b.name.toUpperCase()}
    </StoreLink>
  );
}

export function BrowserGrid() {
  return (
    <div className="grid-auto" style={{ ['--min' as string]: '260px' }}>
      {INSTALLABLE.map((b) => (
        <div key={b.id} id={b.id} className="card stack" style={{ gap: 12 }}>
          <StoreLink b={b} className="btn btn--primary" style={{ justifyContent: 'flex-start', paddingLeft: 8 }}>
            <Glyph b={b} size={36} />
            ADD TO {b.name.toUpperCase()}
          </StoreLink>
          <span className="muted" style={{ fontWeight: 700 }}>
            {b.store}
            {!b.url && ' · listing coming soon'}
          </span>
        </div>
      ))}
    </div>
  );
}
