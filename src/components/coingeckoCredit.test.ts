import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { COINGECKO_URL } from '../lib/coingeckoCredit';
import { CoinGeckoCredit } from './CoinGeckoCredit';

describe('CoinGecko attribution', () => {
  it('links the credit to CoinGecko', () => {
    const html = renderToStaticMarkup(createElement(CoinGeckoCredit));
    expect(html).toBe(`Data by <a class="cg-credit" href="${COINGECKO_URL}" target="_blank" rel="noreferrer">CoinGecko API</a>`);
  });

  it('leaves no unlinked "Data by CoinGecko API" in the app', () => {
    const files = ['src/components', 'src/pages'].flatMap((d) =>
      readdirSync(join(process.cwd(), d))
        .filter((f) => f.endsWith('.tsx') && f !== 'CoinGeckoCredit.tsx')
        .map((f) => join(process.cwd(), d, f)),
    );
    expect(files.length).toBeGreaterThan(10);
    const plain = files.filter((f) => readFileSync(f, 'utf8').includes('Data by CoinGecko API'));
    expect(plain).toEqual([]);
  });
});
