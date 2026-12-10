/**
 * Numbers for the revamped pet page: five vital tiles that lead with a real figure, and the
 * dashed "receipts" under each chat reply that say which data it came from.
 */
import { fmtNum, fmtPct, fmtUsd, type Pet } from './engine';
import { SOURCE_LABEL, type Source } from './talk/answers';

export interface Vital {
  id: keyof Pet['stats'];
  label: string;
  /** 0 to 100, for the meter. */
  pct: number;
  /** The figure behind the stat, e.g. "Liq $1.4M". */
  value: string;
  /** For colouring a change green or red; null when the figure isn't a change. */
  change: number | null;
  color: string;
}

/** Share of the last 24h's trades that were buys, in whole %, or null with no trades. */
export function buyShare(buys: number, sells: number): number | null {
  const total = buys + sells;
  return total > 0 ? Math.round((buys / total) * 100) : null;
}

export function vitals(pet: Pet): Vital[] {
  const t = pet.token;
  const buys = buyShare(t.buys24h, t.sells24h);
  return [
    { id: 'health', label: 'Health', pct: pet.stats.health, value: `Liq ${fmtUsd(t.liquidityUsd)}`, change: null, color: 'var(--mint)' },
    { id: 'hunger', label: 'Hunger', pct: pet.stats.hunger, value: `Vol ${fmtUsd(t.volume24h)}`, change: null, color: 'var(--pink)' },
    { id: 'mood', label: 'Mood', pct: pet.stats.mood, value: `${fmtPct(t.change24h)} 24h`, change: t.change24h, color: 'var(--sky)' },
    {
      id: 'family',
      label: 'Family',
      pct: pet.stats.family,
      value: t.holders ? `${fmtNum(t.holders)} holders` : t.holdersChange24h != null ? `${fmtPct(t.holdersChange24h)} holders` : '—',
      change: null,
      color: 'var(--lilac)',
    },
    {
      id: 'energy',
      label: 'Energy',
      pct: pet.stats.energy,
      value: buys === null ? `${Math.round(pet.stats.energy)}% buys` : `${buys}% buys`,
      change: null,
      color: 'var(--alarm)',
    },
  ];
}

export interface Receipt {
  /** Short, with the number when there is one: "Vol 24h $8.4M". */
  text: string;
  /** The source in full, for the tooltip. */
  title: string;
}

/** The receipts for one chat reply: one or two short chips per data source it used. */
export function receipts(sources: readonly Source[], pet: Pet, solChange24h?: number | null): Receipt[] {
  const t = pet.token;
  const out: Receipt[] = [];
  const add = (s: Source, text: string) => out.push({ text, title: SOURCE_LABEL[s] });
  for (const s of new Set(sources)) {
    if (s === 'market') {
      add(s, `24h ${fmtPct(t.change24h)}`);
      add(s, `Vol 24h ${fmtUsd(t.volume24h)}`);
    } else if (s === 'trades') {
      const b = buyShare(t.buys24h, t.sells24h);
      add(s, b === null ? 'No trades 24h' : `Buys ${b}%`);
    } else if (s === 'holders') add(s, t.holders ? `${fmtNum(t.holders)} holders` : 'Holder count');
    else if (s === 'whales') add(s, t.top10HolderPct != null ? `Top 10 hold ${Math.round(t.top10HolderPct)}%` : 'Top-10 share');
    else if (s === 'candles') add(s, '30 daily candles');
    else if (s === 'holder-chart') add(s, 'Holders, 30 days');
    else if (s === 'sol') add(s, solChange24h != null ? `SOL ${fmtPct(solChange24h)}` : 'SOL 24h');
    else if (s === 'fans') add(s, 'Fan wall, devnet');
    else add(s, 'Petto rules');
  }
  return out;
}
