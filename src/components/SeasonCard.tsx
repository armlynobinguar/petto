import { Link } from 'react-router-dom';
import type { FanWall } from '../actions/feed';
import type { PetHistory } from '../pet/history';
import { medal, type PetEntry } from '../season/board';
import { daysLeft, seasonAt } from '../season/calendar';
import { NO_FANS, scoreSeason } from '../season/score';
import { sentenceCase } from '../pet/tone';
import { Card, Chip } from './ui';

/**
 * A pet's season so far, on its profile: its points by part and its rank when it's on the board.
 * A pet off the board is scored here, from the history it already remembers and its fan wall.
 */
export function SeasonCard({ history, fans, entry, sample }: { history: PetHistory | null; fans: FanWall | null; entry: PetEntry | null; sample: boolean }) {
  const season = seasonAt();
  // On the board, show the board's own numbers so the two always agree; otherwise score it here.
  const local = scoreSeason(history, season, fans?.season ?? NO_FANS);
  const score = entry ? { total: entry.points, parts: entry.parts } : local;
  return (
    <Card flat className="stack" style={{ gap: 10 }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 className="t-h3">{sentenceCase(season.label)}</h2>
        <Chip bg={entry ? 'var(--yellow)' : 'var(--paper)'}>{entry ? `Rank ${medal(entry.rank)}` : 'Not ranked yet'}</Chip>
      </div>
      <div className="row" style={{ alignItems: 'baseline', gap: 8 }}>
        <span className="t-h1 num" style={{ fontSize: 40 }}>
          {score.total.toLocaleString()}
        </span>
        <span className="muted" style={{ fontWeight: 700 }}>
          points · {daysLeft(season)} days left
        </span>
      </div>
      <dl className="stack" style={{ gap: 6, margin: 0 }}>
        {score.parts.map((p) => (
          <div key={p.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 8 }}>
            <dt>
              <b>{p.label}</b> <span className="muted">· {p.detail}</span>
            </dt>
            <dd className="num" style={{ margin: 0 }}>
              {p.points > 0 ? '+' : p.points < 0 ? '−' : ''}
              {Math.abs(p.points).toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>
      <span className="muted">
        {entry
          ? 'On the board with trending pets.'
          : sample
            ? 'Sample pets score by the same rules but aren’t ranked.'
            : 'Cheer this pet from its fan wall to put it on the board.'}{' '}
        <Link to="/season" style={{ color: 'inherit', fontWeight: 700 }}>
          See the leaderboards
        </Link>
      </span>
    </Card>
  );
}
