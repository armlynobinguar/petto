import { Link } from 'react-router-dom';
import { INSTALLABLE, isMobile, type BrowserInfo } from '../lib/browser';
import { useBrowser } from '../lib/useBrowser';

function Glyph({ b, size = 36 }: { b: BrowserInfo; size?: number }) {
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: 8,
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

/** Link to the store listing, or the download steps on the extension page while it isn't published yet. */
function StoreLink({ b, className, style, children }: { b: BrowserInfo; className?: string; style?: React.CSSProperties; children: React.ReactNode }) {
  if (b.url) {
    return (
      <a href={b.url} target="_blank" rel="noreferrer" className={className} style={style}>
        {children}
      </a>
    );
  }
  return (
    <Link to="/extension#install" className={className} style={style}>
      {children}
    </Link>
  );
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
        {b.name} · coming soon
      </button>
    );
  }

  return (
    <StoreLink b={b} className={`btn ${compact ? '' : 'btn--primary btn--lg'}`} style={{ paddingLeft: 8 }}>
      <Glyph b={b} size={compact ? 32 : 44} />
      Add to {b.name}
    </StoreLink>
  );
}

/**
 * One tile per browser. A browser with a store listing gets an "Add to" button; until then the tile only
 * says it works with the download, rather than a big button that scrolls back up the same page.
 */
export function BrowserGrid() {
  return (
    <div className="grid-auto" style={{ ['--min' as string]: '220px' }}>
      {INSTALLABLE.map((b) => (
        <div key={b.id} id={b.id} className="card card--flat stack" style={{ gap: 12 }}>
          {b.url ? (
            <StoreLink b={b} className="btn btn--primary" style={{ justifyContent: 'flex-start', paddingLeft: 8 }}>
              <Glyph b={b} size={36} />
              Add to {b.name}
            </StoreLink>
          ) : (
            <span className="row" style={{ gap: 10, font: '17px var(--font-display)' }}>
              <Glyph b={b} size={36} />
              {b.name}
            </span>
          )}
          <span className="muted" style={{ fontWeight: 700 }}>
            {b.url ? b.store : `Works with the download · ${b.store} listing coming soon`}
          </span>
        </div>
      ))}
    </div>
  );
}
