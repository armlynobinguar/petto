import { fmtPct, fmtUsd } from '../pet/engine';
import { dayLabel, type PetHistory } from '../pet/history';
import { MOOD_LABEL } from '../pet/species';
import { MOOD_TONE } from '../pet/tone';
import { CoinGeckoCredit } from './CoinGeckoCredit';

/**
 * The pet's month at a glance: one square per day, coloured by that day's mood, with the day's
 * move and volume on hover and for screen readers.
 */
export function MoodStrip({ history }: { history: PetHistory }) {
  if (!history.days.length) return null;
  const counts = history.days.reduce<Record<string, number>>((c, d) => ({ ...c, [d.mood]: (c[d.mood] ?? 0) + 1 }), {});
  const summary = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([m, n]) => `${n} ${MOOD_LABEL[m as keyof typeof MOOD_LABEL].toLowerCase()}`)
    .join(', ');
  return (
    <figure className="stack" style={{ gap: 6, margin: 0 }}>
      <ol
        aria-label={`Mood over the last ${history.days.length} days: ${summary}`}
        style={{ display: 'grid', gridTemplateColumns: `repeat(${history.days.length}, minmax(0, 1fr))`, gap: 2, listStyle: 'none', margin: 0, padding: 0 }}
      >
        {history.days.map((d) => (
          <li
            key={d.t}
            title={`${dayLabel(d.t)}: ${MOOD_LABEL[d.mood]}, ${fmtPct(d.changePct)}, ${fmtUsd(d.volume)} traded`}
            style={{ height: 22, background: MOOD_TONE[d.mood], border: '1.5px solid var(--ink)', borderRadius: 3 }}
          >
            <span className="sr-only">
              {dayLabel(d.t)}: {MOOD_LABEL[d.mood].toLowerCase()}, {fmtPct(d.changePct)}
            </span>
          </li>
        ))}
      </ol>
      <figcaption className="muted" style={{ fontSize: 12 }}>
        {dayLabel(history.days[0].t)} → today · {summary}
        {history.sample ? (
          ' · sample month'
        ) : (
          <>
            {' '}
            · from daily candles · <CoinGeckoCredit />
          </>
        )}
      </figcaption>
    </figure>
  );
}
