import { useState } from 'react';

/** Token logo from CoinGecko, falling back to a ticker badge if missing or broken. */
export function TokenLogo({ src, symbol, size = 28 }: { src?: string; symbol: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  const box = {
    width: size,
    height: size,
    flex: 'none' as const,
    border: '2px solid var(--ink)',
    borderRadius: '50%',
    background: 'var(--paper)',
    overflow: 'hidden' as const,
  };
  if (!src || broken) {
    return (
      <span
        aria-hidden
        style={{ ...box, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', font: `${Math.round(size * 0.42)}px var(--font-display)` }}
      >
        {symbol.slice(0, 1)}
      </span>
    );
  }
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setBroken(true)}
      style={{ ...box, objectFit: 'cover' }}
    />
  );
}
