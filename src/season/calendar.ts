/**
 * Seasons: one per calendar month, in UTC. Season 1 is December 2026, the month Petto launched.
 *
 * Everything a season scores (good days, glow-up, milestones, fan actions) has to happen
 * between its start and its end, so every pet starts each month from zero.
 */

export const SEASON_ONE_YEAR = 2026;
/** December, as JavaScript counts months. */
export const SEASON_ONE_MONTH = 11;

export interface Season {
  /** 1 for December 2026, 2 for January 2027, and so on. */
  number: number;
  /** First moment of the season, unix seconds (UTC midnight on the 1st). */
  start: number;
  /** First moment of the next season, unix seconds. */
  end: number;
  /** "SEASON 1" */
  label: string;
  /** "DEC 2026" */
  month: string;
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** The season with this number. Numbers below 1 are clamped to Season 1. */
export function seasonNumbered(n: number): Season {
  const number = Math.max(1, Math.floor(n));
  const months = SEASON_ONE_MONTH + number - 1;
  const year = SEASON_ONE_YEAR + Math.floor(months / 12);
  const month = months % 12;
  return {
    number,
    start: Date.UTC(year, month, 1) / 1000,
    end: Date.UTC(year, month + 1, 1) / 1000,
    label: `SEASON ${number}`,
    month: `${MONTHS[month]} ${year}`,
  };
}

/** The season running at `now` (milliseconds). Anything before Season 1 counts as Season 1. */
export function seasonAt(now = Date.now()): Season {
  const d = new Date(now);
  const n = (d.getUTCFullYear() - SEASON_ONE_YEAR) * 12 + d.getUTCMonth() - SEASON_ONE_MONTH + 1;
  return seasonNumbered(n);
}

/** Whole days left in the season, counting today; 0 once it has ended. */
export function daysLeft(season: Season, now = Date.now()): number {
  const left = season.end - now / 1000;
  return left <= 0 ? 0 : Math.ceil(left / 86_400);
}

/** True when unix second `t` falls inside the season. */
export const inSeason = (season: Season, t: number) => t >= season.start && t < season.end;

/** "Ends 1 Jan" for the board's header. */
export function endsLabel(season: Season): string {
  const d = new Date(season.end * 1000);
  return `Ends ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()][0]}${MONTHS[d.getUTCMonth()].slice(1).toLowerCase()}`;
}
